'use strict';
// Gộp ba chiều: base = bản đồng bộ gần nhất, local = máy này, remote = trên Drive.
// Phía nào không đổi so với base thì lấy phía kia, nên việc xóa cũng được chuyển đi đúng;
// cả hai cùng đổi thì gộp từng mục, không bên nào ghi đè cả khối. base = undefined ở lần kết nối đầu.
const SyncMerge=(()=>{
 const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x), num=x=>Number.isFinite(x)?x:0, own=(o,k)=>isObj(o)&&Object.hasOwn(o,k)?o[k]:undefined;
 function eq(a,b){
  if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a))return a.length===b.length&&a.every((x,i)=>eq(x,b[i]));
  const live=o=>Object.keys(o).filter(k=>o[k]!==undefined),x=live(a),y=live(b);return x.length===y.length&&x.every(k=>Object.hasOwn(b,k)&&eq(a[k],b[k]));
 }
 // Một phía sửa, phía kia xóa: giữ bản đã sửa để không mất dữ liệu.
 function merge(b,l,r,tie=(b,l)=>l){
  if(eq(l,r))return l;if(eq(l,b))return r;if(eq(r,b))return l;if(l===undefined)return r;if(r===undefined)return l;
  return isObj(l)&&isObj(r)?each(b,l,r,(x,y,z,k)=>merge(x,y,z,(p,q,s)=>tie(p,q,s,k))):tie(b,l,r);
 }
 function each(b,l,r,fn){const out={};for(const k of new Set([...Object.keys(l||{}),...Object.keys(r||{})])){if(k==='__proto__')continue;const v=fn(own(b,k),own(l,k),own(r,k),k);if(v!==undefined)out[k]=v;}return out;}
 // Bộ đếm: cộng phần tăng của cả hai máy; lần đầu chưa có mốc thì lấy số lớn hơn để không đếm trùng.
 const count=(b,l,r,known)=>known?Math.max(0,num(b)+(num(l)-num(b))+(num(r)-num(b))):Math.max(num(l),num(r));
 const counters=(b,l,r,known)=>each(b,l,r,(x,y,z)=>count(x,y,z,known));

 const dayMs=d=>Math.max(num(d?.studyMs),num(d?.seconds)*1000);
 function mergeDay(b,l,r,known){
  // Hai máy cùng tăng một lượng bằng nhau vẫn là hai lần học, nên không rút gọn khi l bằng r.
  if(l===undefined)return r;if(r===undefined)return l;if(!known&&eq(l,r))return l;if(b!==undefined&&eq(l,b))return r;if(b!==undefined&&eq(r,b))return l;
  const studyMs=Math.min(86400000,count(dayMs(b),dayMs(l),dayMs(r),known)),localLeads=dayMs(l)-dayMs(b)>=dayMs(r)-dayMs(b);
  const out={...merge(b,l,r,(x,y,z)=>localLeads?y:z)};out.studyMs=studyMs;out.seconds=Math.floor(studyMs/1000);out.complete=out.seconds>=300;return out;
 }
 const wordTie=(b,l,r,k)=>k==='learned'?!!(l||r):k==='first'?(l<r?l:r):k==='last'?(l>r?l:r):(l===''||l==null)?r:l;
 const words=(b,l,r)=>each(b,l,r,(x,y,z)=>merge(x,y,z,wordTie));

 // Bài đang mở là một khối: bài, đáp án và nhận xét phải đi cùng nhau.
 const ACTIVE=['lesson','lessonStep','revealed','answers','feedback','readAt','readBy'];
 const active=s=>s===undefined?undefined:Object.fromEntries(ACTIVE.map(k=>[k,k==='lesson'?s.lesson||null:s[k]]));
 // Cùng một văn bản được phân tích, hai máy cùng mở: là một bài, không tách thành hai.
 const sameSource=(a,b)=>a.mode==='read'&&b.mode==='read'&&typeof a.sourceText==='string'&&!!a.sourceText.trim()&&a.sourceText===b.sourceText;
 const sameLesson=(a,b)=>!!a?.lesson&&!!b?.lesson&&(!!a.lesson.vocabId&&a.lesson.vocabId===b.lesson.vocabId||sameSource(a.lesson,b.lesson)||!a.lesson.vocabId&&eq(a.lesson.sentences,b.lesson.sentences));
 // Trả về [bài được giữ, bài còn lại (nếu khác), phía thắng]. Hai máy mở hai bài khác nhau: bài đọc gần nhất thắng.
 function mergeActive(A,L,R,step){
  if(eq(L,R))return [L,null,null];if(A&&eq(R,A))return [L,null,'l'];if(A&&eq(L,A))return [R,null,'r'];
  const later=num(R.readAt)>num(L.readAt)?'r':num(L.readAt)>num(R.readAt)?'l':null;
  if(sameLesson(L,R)){const out=merge(sameLesson(A,L)?A:undefined,L,R,(x,y,z)=>y===''||y==null?z:y),lead=later==='r'?R:L;for(const k of ['readAt','readBy','lessonStep'])out[k]=lead[k];return [out,null,later];}
  if(!L.lesson&&!R.lesson)return [later==='r'?R:L,null,later];
  // Một phía không có bài: chỉ coi là chủ động bỏ bài khi việc đó xảy ra sau lần đọc cuối ở phía kia.
  if(!L.lesson||!R.lesson){const has=L.lesson?'l':'r',empty=has==='l'?R:L,full=has==='l'?L:R;if(num(empty.readAt)>num(full.readAt))return [empty,sameLesson(A,full)?null:full,has==='l'?'r':'l'];return [full,null,has];}
  const side=later||(L.lessonStep!==step&&R.lessonStep===step?'r':'l');return side==='r'?[R,L,'r']:[L,R,'l'];
 }
 function mergeProgress(b,l,r){
  const known=b!==undefined,special=new Set([...ACTIVE,'days','focusCounts','newVocab','ignoredVocab','savedLessons','vocabLessonSeq','schemaVersion','step','otherLesson']);
  const rest=o=>o===undefined?undefined:Object.fromEntries(Object.entries(o).filter(([k])=>!special.has(k)));
  const out=merge(rest(b),rest(l),rest(r))||{};
  out.days=each(b?.days,l.days,r.days,(x,y,z)=>mergeDay(x,y,z,known));
  out.focusCounts=counters(b?.focusCounts,l.focusCounts,r.focusCounts,known);
  out.newVocab=words(b?.newVocab,l.newVocab,r.newVocab);out.ignoredVocab=words(b?.ignoredVocab,l.ignoredVocab,r.ignoredVocab);
  out.savedLessons=each(b?.savedLessons,l.savedLessons,r.savedLessons,(x,y,z)=>eq(y,z)?y:eq(y,x)?z:eq(z,x)?y:y??z);
  out.vocabLessonSeq=Math.max(num(l.vocabLessonSeq),num(r.vocabLessonSeq));out.schemaVersion=Math.max(num(l.schemaVersion),num(r.schemaVersion))||undefined;
  const last=Object.keys(out.days).sort().pop(),A=active(b),L=active(l),R=active(r),[pick,lost,side]=mergeActive(A,L,R,out.days[last]?.step);
  Object.assign(out,pick);out.answers??={};out.feedback??={};out.revealed=!!out.revealed;out.lessonStep=out.lesson&&Number.isInteger(out.lessonStep)?out.lessonStep:-1;
  // Bài không được chọn vẫn còn đó để mở lại, không bị mất.
  const lo=l.otherLesson||null,ro=r.otherLesson||null,bo=b?.otherLesson||null;
  out.otherLesson=lost||(eq(lo,ro)||known&&eq(ro,bo)?lo:known&&eq(lo,bo)?ro:num(ro?.readAt)>num(lo?.readAt)?ro:lo||ro);
  if(sameLesson(out.otherLesson,out))out.otherLesson=null;
  // Kỹ năng của hôm nay phải khớp với bài được giữ, nếu không bài sẽ bị đóng lại.
  const from=(side==='r'?r:l).days?.[last];if(side&&out.lesson&&from&&from.step===out.lessonStep&&out.days[last].step!==from.step)out.days[last]={...out.days[last],step:from.step,choicePending:from.choicePending};
  out.step=out.days[last]?.step??num(l.step);
  return out;
 }

 const SET=['date','targets','sections','answers','submitted'],setOf=d=>d?.targets||d?.sections?.some?.(Boolean)?Object.fromEntries(SET.map(k=>[k,d[k]])):null;
 const work=s=>(s.sections||[]).filter(Boolean).length*100+Object.keys(s.answers||{}).length+(s.submitted||[]).filter(Boolean).length*1000;
 function mergeDraft(b,l,r){
  // Phiên bản cũ của app không gửi bản nháp: thiếu thì giữ nguyên, không coi là đã xóa.
  if(l===undefined)return r;if(r===undefined)return l;if(eq(l,r)||b!==undefined&&eq(r,b))return l;if(b!==undefined&&eq(l,b))return r;
  if(!l.text?.trim()!==!r.text?.trim()&&b===undefined)return l.text?.trim()?l:r;return num(r.at)>num(l.at)?r:l;
 }
 // Bài đang phân tích dở. Cùng bài thì gộp các câu đã xong của cả hai máy, không bao giờ bớt câu.
 const sameJob=(a,b)=>!!a&&!!b&&a.mode===b.mode&&(a.mode==='read'?a.text===b.text:a.jobId===b.jobId);
 function mergeJob(b,l,r){
  if(l===undefined)return r;if(r===undefined)return l;
  if(sameJob(l,r)){
   const known=sameJob(b,l),run=known?merge(b.run,l.run,r.run,(x,y,z)=>num(z?.at)>num(y?.at)?z:y)??null:num(r.run?.at)>num(l.run?.at)?r.run:l.run||r.run,lead=num(r.at)>num(l.at)?r:l;
   return {...lead,results:{...r.results,...l.results},used:[...new Set([...(l.used||[]),...(r.used||[])])].sort(),exercises:l.exercises?.length?l.exercises:r.exercises,size:Math.min(l.size||4,r.size||4),run};
  }
  if(eq(l,r)||b!==undefined&&eq(r,b))return l;if(b!==undefined&&eq(l,b))return r;if(!l||!r)return l||r;return num(r.at)>num(l.at)?r:l;
 }
 function mergeProgressDoc(b,l,r){
  const progress=mergeProgress(b?.progress,l.progress,r.progress),draft=mergeDraft(b?.draft,l.draft,r.draft);let job=mergeJob(b?.job,l.job,r.job);
  // Bài đã mở xong thì không còn gì để phân tích tiếp; bài đọc dở phải khớp với văn bản được giữ.
  if(job?.mode==='read'&&draft&&job.text!==draft.text)job=[l.job,r.job].find(x=>x?.mode==='read'&&x.text===draft.text)||null;if(progress.lesson)job=null;
  return {progress,drill:mergeDrill(b?.drill,l.drill,r.drill),draft,job};
 }
 function mergeDrill(b,l,r){
  const known=b!==undefined,out={history:each(b?.history,l.history,r.history,(x,y,z)=>merge(x,y,z,(p,q,s)=>num(q)>=num(s)?q:s)),counts:counters(b?.counts,l.counts,r.counts,known)};
  const A=setOf(b),L=setOf(l),R=setOf(r);let pick;
  if(eq(L,R)||known&&eq(R,A))pick=L||R;else if(known&&eq(L,A))pick=R||L;else if(!L||!R)pick=L||R;
  else if(L.date!==R.date)pick=L.date>R.date?L:R;
  else if(eq(L.sections,R.sections))pick={...L,answers:{...R.answers,...L.answers},submitted:[0,1,2].map(i=>!!(L.submitted?.[i]||R.submitted?.[i]))};
  else pick=work(L)>=work(R)?L:R;
  return Object.assign(out,pick||{});
 }

 // Phía không đổi thì lấy nguyên phía kia, kể cả thứ tự; nếu không hai máy có thứ tự khác nhau sẽ ghi qua ghi lại mãi.
 function list(b,l,r,key){
  if(eq(l,r)||b&&eq(r,b))return l||[];if(b&&eq(l,b))return r||[];
  const map=a=>{const m={},seen={};for(const x of a||[]){const k=key(x);seen[k]=(seen[k]||0)+1;m[k+'\u0000'+seen[k]]=x;}return m;};
  return Object.values(each(map(b),map(l),map(r),(x,y,z)=>merge(x,y,z)));
 }
 function mergeLibrary(b,l,r){
  const by=k=>x=>String(x?.[k]??''),all=x=>JSON.stringify(x,isObj(x)?Object.keys(x).sort():undefined);
  return {format:'nihongo-library-v1',grammar:list(b?.grammar,l.grammar,r.grammar,by('id')),known_vocab:list(b?.known_vocab,l.known_vocab,r.known_vocab,all),sources:list(b?.sources,l.sources,r.sources,by('name')),imports:list(b?.imports,l.imports,r.imports,by('name'))};
 }
 // Thư mục mở cho mọi người có link sửa, nên dữ liệu tải về phải được kiểm tra trước khi dùng.
 const DATE=/^\d{4}-\d{2}-\d{2}$/;
 const texts=(o,...ks)=>isObj(o)&&ks.every(k=>typeof o[k]==='string');
 const row=r=>texts(r,'vi')&&!!r.vi.trim()&&Array.isArray(r.grammar)&&r.grammar.every(g=>texts(g,'pattern','structure','meaning','usage','example','exampleVi','source'))&&Array.isArray(r.vocab)&&r.vocab.every(v=>texts(v,'ja','vi'));
 const who=x=>isObj(x)&&typeof x.id==='string'?{id:x.id.slice(0,40),name:String(x.name||'thiết bị khác').slice(0,40)}:null;
 function cleanJob(j){
  if(!isObj(j)||!['read','speak','translate'].includes(j.mode)||!isObj(j.results)||typeof j.jobId!=='string'||!/^[a-z0-9-]{12,80}$/.test(j.jobId))return null;
  if(j.mode==='read'?typeof j.text!=='string'||!j.text.trim()||j.text.length>15000:!texts(j.plan,'title','intro')||!Array.isArray(j.plan.exercises)||!j.plan.exercises.every(e=>texts(e,'direction','prompt','answer','explanation'))||j.mode==='speak'&&(!Array.isArray(j.plan.sentences)||!j.plan.sentences.every(x=>texts(x,'speaker','ja'))))return null;
  const ex=(Array.isArray(j.exercises)?j.exercises:[]).filter(e=>texts(e,'direction','prompt','answer','explanation')),soon=Date.now()+300000;
  return {mode:j.mode,text:j.mode==='read'?j.text:'',topic:typeof j.topic==='string'?j.topic:'',step:Number.isInteger(j.step)?j.step:-1,jobId:j.jobId,results:Object.fromEntries(Object.entries(j.results).filter(([k,v])=>/^[1-9]\d{0,3}$/.test(k)&&row(v))),used:(Array.isArray(j.used)?j.used:[]).filter(x=>typeof x==='string'),...(j.mode==='read'?{exercises:ex}:{plan:j.plan}),size:Number.isInteger(j.size)&&j.size>0&&j.size<=4?j.size:4,at:Math.min(num(j.at),soon),by:who(j.by),run:who(j.run)?{...who(j.run),at:Math.min(num(j.run.at),soon)}:null};
 }
 function cleanProgress(x){
  if(!isObj(x)||!isObj(x.progress)||!isObj(x.progress.days))throw Error('BAD_FILE');
  const p={...x.progress},d=isObj(x.drill)?x.drill:{};
  p.days=Object.fromEntries(Object.entries(p.days).filter(([k,v])=>DATE.test(k)&&isObj(v)&&Number.isInteger(v.step)&&v.step>=0));
  for(const k of ['focusCounts','newVocab','ignoredVocab','savedLessons','studyTopics','answers','feedback'])if(!isObj(p[k]))p[k]={};
  for(const box of [p.newVocab,p.ignoredVocab])for(const [k,v] of Object.entries(box)){if(!isObj(v)||typeof v.word!=='string'||v.key!==k){delete box[k];continue;}if(!isObj(v.lessons))v.lessons={};for(const e of Object.values(v.lessons)){if(isObj(e)){e.count=num(e.count);if(!Array.isArray(e.examples))e.examples=[];}}}
  const lessonOk=x=>isObj(x)&&x.pending!==true&&Array.isArray(x.sentences)&&x.sentences.length>0&&x.sentences.every(y=>isObj(y)&&typeof y.ja==='string'&&y.ja.trim()&&typeof y.vi==='string'&&Array.isArray(y.grammar))&&Array.isArray(x.exercises)&&x.exercises.every(isObj);
  const reading=x=>{x.readAt=Math.min(num(x.readAt),Date.now()+300000);delete x.readPos;x.readBy=isObj(x.readBy)&&typeof x.readBy.id==='string'?{id:x.readBy.id.slice(0,40),name:String(x.readBy.name||'thiết bị khác').slice(0,40)}:undefined;return x;};
  if(!lessonOk(p.lesson)){p.lesson=null;p.lessonStep=-1;}reading(p);
  p.otherLesson=isObj(p.otherLesson)&&lessonOk(p.otherLesson.lesson)?reading({...p.otherLesson,answers:isObj(p.otherLesson.answers)?p.otherLesson.answers:{},feedback:isObj(p.otherLesson.feedback)?p.otherLesson.feedback:{}}):null;
  const draft=isObj(x.draft)&&typeof x.draft.text==='string'?{text:x.draft.text.slice(0,500000),topic:typeof x.draft.topic==='string'?x.draft.topic:'',source:isObj(x.draft.source)?x.draft.source:null,at:Math.min(num(x.draft.at),Date.now()+300000)}:undefined;
  for(const k of Object.keys(p.focusCounts))p.focusCounts[k]=num(p.focusCounts[k]);
  const history=Object.fromEntries(Object.entries(isObj(d.history)?d.history:{}).filter(([k,v])=>DATE.test(k)&&isObj(v)).map(([k,v])=>[k,{correct:num(v.correct),total:num(v.total)}]));
  const counts=Object.fromEntries(Object.entries(isObj(d.counts)?d.counts:{}).map(([k,v])=>[k,num(v)]));
  return {progress:p,drill:{...d,history,counts},draft,job:x.job===undefined?undefined:cleanJob(x.job)};
 }
 function cleanLibrary(x){
  if(!isObj(x)||!Array.isArray(x.grammar)||!Array.isArray(x.known_vocab)||!x.grammar.every(g=>isObj(g)&&['id','pattern','meaning'].every(k=>typeof g[k]==='string'))||!x.known_vocab.every(v=>isObj(v)&&typeof v.headword==='string'&&Array.isArray(v.keys)))throw Error('BAD_FILE');
  return {format:'nihongo-library-v1',grammar:x.grammar.map(g=>({...g,page:num(g.page)})),known_vocab:x.known_vocab,sources:Array.isArray(x.sources)?x.sources:[],imports:Array.isArray(x.imports)?x.imports:[]};
 }
 return {eq,merge,mergeDrill,state:mergeProgress,cleanLibrary,cleanProgress,
  sameJob,progress:mergeProgressDoc,library:mergeLibrary};
})();
