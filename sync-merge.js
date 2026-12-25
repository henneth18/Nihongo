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
  const out=merge(b,l,r,(x,y,z)=>localLeads?y:z);out.studyMs=studyMs;out.seconds=Math.floor(studyMs/1000);out.complete=out.seconds>=300;return out;
 }
 const wordTie=(b,l,r,k)=>k==='learned'?!!(l||r):k==='first'?(l<r?l:r):k==='last'?(l>r?l:r):(l===''||l==null)?r:l;
 const words=(b,l,r)=>each(b,l,r,(x,y,z)=>merge(x,y,z,wordTie));

 // Bài đang mở là một khối: bài, đáp án và nhận xét phải đi cùng nhau.
 const ACTIVE=['lesson','lessonStep','revealed','answers','feedback'];
 const active=s=>s?.lesson?Object.fromEntries(ACTIVE.map(k=>[k,s[k]])):null;
 const sameLesson=(a,b)=>!!a?.lesson&&!!b?.lesson&&(a.lesson.vocabId?a.lesson.vocabId===b.lesson.vocabId:eq(a.lesson.sentences,b.lesson.sentences));
 const MODES=['read','speak','translate'];
 function mergeProgress(b,l,r){
  const known=b!==undefined,special=new Set([...ACTIVE,'days','focusCounts','newVocab','ignoredVocab','savedLessons','vocabLessonSeq','schemaVersion','step']);
  const rest=o=>o===undefined?undefined:Object.fromEntries(Object.entries(o).filter(([k])=>!special.has(k)));
  const out=merge(rest(b),rest(l),rest(r))||{};
  out.days=each(b?.days,l.days,r.days,(x,y,z)=>mergeDay(x,y,z,known));
  out.focusCounts=counters(b?.focusCounts,l.focusCounts,r.focusCounts,known);
  out.newVocab=words(b?.newVocab,l.newVocab,r.newVocab);out.ignoredVocab=words(b?.ignoredVocab,l.ignoredVocab,r.ignoredVocab);
  out.savedLessons=each(b?.savedLessons,l.savedLessons,r.savedLessons,(x,y,z)=>eq(y,z)?y:eq(y,x)?z:eq(z,x)?y:y??z);
  out.vocabLessonSeq=Math.max(num(l.vocabLessonSeq),num(r.vocabLessonSeq));out.schemaVersion=Math.max(num(l.schemaVersion),num(r.schemaVersion))||undefined;
  const A=active(b),L=active(l),R=active(r);let pick;
  if(eq(L,R)||eq(R,A)&&known)pick=L;else if(eq(L,A)&&known)pick=R;else if(!L||!R)pick=L||R;
  else if(sameLesson(L,R))pick=merge(sameLesson(A,L)?A:undefined,L,R,(x,y,z)=>y===''||y==null?z:y);
  else{
   const last=Object.keys(out.days).sort().pop(),step=out.days[last]?.step;pick=L.lessonStep!==step&&R.lessonStep===step?R:L;
   const lose=pick===L?R:L,slot=MODES[((num(lose.lessonStep)%3)+3)%3];
   if(!out.savedLessons[slot])out.savedLessons[slot]={lesson:lose.lesson,revealed:!!lose.revealed,answers:lose.answers||{},feedback:lose.feedback||{}};
  }
  Object.assign(out,pick||{lesson:null,lessonStep:-1,revealed:false,answers:{},feedback:{}});
  const days=Object.keys(out.days).sort();out.step=out.days[days.pop()]?.step??num(l.step);
  return out;
 }

 const SET=['date','targets','sections','answers','submitted'],setOf=d=>d?.targets||d?.sections?.some?.(Boolean)?Object.fromEntries(SET.map(k=>[k,d[k]])):null;
 const work=s=>(s.sections||[]).filter(Boolean).length*100+Object.keys(s.answers||{}).length+(s.submitted||[]).filter(Boolean).length*1000;
 function mergeDrill(b,l,r){
  const known=b!==undefined,out={history:each(b?.history,l.history,r.history,(x,y,z)=>merge(x,y,z,(p,q,s)=>num(q)>=num(s)?q:s)),counts:counters(b?.counts,l.counts,r.counts,known)};
  const A=setOf(b),L=setOf(l),R=setOf(r);let pick;
  if(eq(L,R)||known&&eq(R,A))pick=L||R;else if(known&&eq(L,A))pick=R||L;else if(!L||!R)pick=L||R;
  else if(L.date!==R.date)pick=L.date>R.date?L:R;
  else if(eq(L.sections,R.sections))pick={...L,answers:{...R.answers,...L.answers},submitted:[0,1,2].map(i=>!!(L.submitted?.[i]||R.submitted?.[i]))};
  else pick=work(L)>=work(R)?L:R;
  return Object.assign(out,pick||{});
 }

 function list(b,l,r,key){
  const map=a=>{const m={},seen={};for(const x of a||[]){const k=key(x);seen[k]=(seen[k]||0)+1;m[k+'\u0000'+seen[k]]=x;}return m;};
  return Object.values(each(map(b),map(l),map(r),(x,y,z)=>merge(x,y,z)));
 }
 function mergeLibrary(b,l,r){
  const by=k=>x=>String(x?.[k]??''),all=x=>JSON.stringify(x);
  return {format:'nihongo-library-v1',grammar:list(b?.grammar,l.grammar,r.grammar,by('id')),known_vocab:list(b?.known_vocab,l.known_vocab,r.known_vocab,all),sources:list(b?.sources,l.sources,r.sources,by('name')),imports:list(b?.imports,l.imports,r.imports,by('name'))};
 }
 // Thư mục mở cho mọi người có link sửa, nên dữ liệu tải về phải được kiểm tra trước khi dùng.
 const DATE=/^\d{4}-\d{2}-\d{2}$/;
 function cleanProgress(x){
  if(!isObj(x)||!isObj(x.progress)||!isObj(x.progress.days))throw Error('BAD_FILE');
  const p={...x.progress},d=isObj(x.drill)?x.drill:{};
  p.days=Object.fromEntries(Object.entries(p.days).filter(([k,v])=>DATE.test(k)&&isObj(v)&&Number.isInteger(v.step)&&v.step>=0));
  for(const k of ['focusCounts','newVocab','ignoredVocab','savedLessons','studyTopics','answers','feedback'])if(!isObj(p[k]))p[k]={};
  for(const box of [p.newVocab,p.ignoredVocab])for(const [k,v] of Object.entries(box)){if(!isObj(v)||typeof v.word!=='string'||v.key!==k){delete box[k];continue;}if(!isObj(v.lessons))v.lessons={};for(const e of Object.values(v.lessons)){if(isObj(e)){e.count=num(e.count);if(!Array.isArray(e.examples))e.examples=[];}}}
  for(const k of Object.keys(p.focusCounts))p.focusCounts[k]=num(p.focusCounts[k]);
  const history=Object.fromEntries(Object.entries(isObj(d.history)?d.history:{}).filter(([k,v])=>DATE.test(k)&&isObj(v)).map(([k,v])=>[k,{correct:num(v.correct),total:num(v.total)}]));
  const counts=Object.fromEntries(Object.entries(isObj(d.counts)?d.counts:{}).map(([k,v])=>[k,num(v)]));
  return {progress:p,drill:{...d,history,counts}};
 }
 function cleanLibrary(x){
  if(!isObj(x)||!Array.isArray(x.grammar)||!Array.isArray(x.known_vocab)||!x.grammar.every(g=>isObj(g)&&['id','pattern','meaning'].every(k=>typeof g[k]==='string'))||!x.known_vocab.every(v=>isObj(v)&&typeof v.headword==='string'&&Array.isArray(v.keys)))throw Error('BAD_FILE');
  return {format:'nihongo-library-v1',grammar:x.grammar.map(g=>({...g,page:num(g.page)})),known_vocab:x.known_vocab,sources:Array.isArray(x.sources)?x.sources:[],imports:Array.isArray(x.imports)?x.imports:[]};
 }
 return {eq,merge,mergeDrill,cleanLibrary,cleanProgress,
  progress:(b,l,r)=>({progress:mergeProgress(b?.progress,l.progress,r.progress),drill:mergeDrill(b?.drill,l.drill,r.drill)}),library:mergeLibrary};
})();
