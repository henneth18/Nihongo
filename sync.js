'use strict';
// Đồng bộ nhiều thiết bị qua một thư mục Google Drive mở quyền chỉnh sửa. Người dùng chỉ dán link thư mục.
// Không gửi: API key, cấu hình AI, cache tin tức, từ điển nhập riêng, giao diện.
const DriveSync=(()=>{
 const endpoint=typeof SYNC_ENDPOINT==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(SYNC_ENDPOINT)?SYNC_ENDPOINT:'';
 const LINK=SCOPE+'sync',DRILL=SCOPE+'grammar-drill-v1',DOCS=['progress','library'],PUSH_MS=180000,PULL_MS=300000,WATCH_MS=20000,STALL_MS=180000;let watching=null;
 const el=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x));
 const MESSAGES={
  BAD_FOLDER:'Link chưa đúng. Hãy dán link của một thư mục Google Drive (có dạng drive.google.com/drive/folders/…).',
  NOT_FOUND:'Không mở được thư mục. Kiểm tra lại link và quyền "Bất kỳ ai có đường liên kết".',
  NOT_SHARED:'Thư mục đang ở chế độ riêng tư. Hãy đổi thành "Bất kỳ ai có đường liên kết" và chọn "Người chỉnh sửa".',
  READ_ONLY:'Thư mục mới cho phép xem. Hãy đổi quyền của đường liên kết thành "Người chỉnh sửa".',
  BAD_FILE:'File đồng bộ trong thư mục bị hỏng hoặc đã bị sửa tay. Dữ liệu trên máy này vẫn nguyên vẹn. Có thể lấy lại bản cũ trong thư mục nihongo-loop-backup.',
  OLD_BROWSER:'Trình duyệt này quá cũ để đọc dữ liệu đồng bộ. Hãy cập nhật trình duyệt rồi thử lại.',
  BUSY:'Máy chủ đồng bộ đang bận. App sẽ thử lại sau.',CONFLICT:'Thiết bị khác đang lưu cùng lúc. App sẽ thử lại sau.',
  WAIT:'Đang tạo hoặc phân tích bài. App sẽ đồng bộ khi xong.',SERVER:'Máy chủ đồng bộ gặp lỗi. Thử lại sau ít phút.',OFFLINE:'Không kết nối được. Dữ liệu vẫn lưu trên máy này và sẽ đồng bộ khi có mạng.'
 };
 const fail=code=>Object.assign(Error(MESSAGES[code]||MESSAGES.SERVER),{code});
 let link=null,running=null,otherTab=false,message='',bad=false,lastTry=0;
 try{const x=JSON.parse(localStorage.getItem(LINK)||'null');if(x&&typeof x.folder==='string')link=x;}catch{}
 const saveLink=()=>link?localStorage.setItem(LINK,JSON.stringify(link)):localStorage.removeItem(LINK);

 let dbp;
 const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('nihongo-sync:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,''),1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
 const get=async k=>{const d=await db();return new Promise((ok,no)=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});};
 const put=async entries=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv','readwrite'),s=t.objectStore('kv');for(const [k,v] of Object.entries(entries))v===undefined?s.delete(k):s.put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||Error('Không lưu được dữ liệu đồng bộ.'));});};
 const forget=()=>put(Object.fromEntries(DOCS.flatMap(k=>[['base:'+k,undefined],['pending:'+k,undefined]])));

 function parseFolder(text){
  const s=String(text||'').trim();if(/^[\w-]{20,120}$/.test(s))return {folder:s};
  let u;try{u=new URL(s);}catch{throw fail('BAD_FOLDER');}
  if(!/(^|\.)drive\.google\.com$/.test(u.hostname))throw fail('BAD_FOLDER');
  const id=u.pathname.match(/\/folders\/([\w-]{10,120})/)?.[1]||(/\/open$/.test(u.pathname)?u.searchParams.get('id'):'');if(!id||!/^[\w-]{10,120}$/.test(id))throw fail('BAD_FOLDER');
  const key=u.searchParams.get('resourcekey');return key?{folder:id,resourceKey:key}:{folder:id};
 }
 async function call(target,body){
  let r;try{r=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({folder:target.folder,resourceKey:target.resourceKey,...body}),signal:AbortSignal.timeout(60000)});}catch{throw fail('OFFLINE');}
  let x;try{x=await r.json();}catch{throw fail('SERVER');}
  if(!x?.ok)throw fail(MESSAGES[x?.code]?x.code:'SERVER');return x;
 }

 // Dữ liệu tải về: giải nén rồi kiểm tra. Hỏng thì báo lỗi, không đụng tới dữ liệu trên máy.
 async function open(k,data){try{return SyncMerge[k==='progress'?'cleanProgress':'cleanLibrary'](await SyncPack.unpack(data));}catch(e){console.error(e);throw fail(e.code==='OLD_BROWSER'?e.code:'BAD_FILE');}}
 // Mã lần lưu ngắn, vì lịch sử 200 mã đi kèm trong mỗi file.
 const newRev=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),x=>(x%36).toString(36)).join('');

 // Ngày hôm nay do app tự tạo lúc mở, chưa học và chưa chọn gì: để máy kia quyết định.
 const bare=d=>{const {dailyFocus,...x}=d||{};return x;};
 function untouchedToday(base){
  const t=today(),d=state.days[t];if(!d||dayMilliseconds(d)||base?.progress?.days?.[t]||state.lesson&&state.lessonStep===state.step)return false;
  const prev=Object.keys(state.days).filter(x=>x<t).sort().pop();return SyncMerge.eq(bare(d),bare(nextDayRecord(prev?state.days[prev]:null,state.studyMode)));
 }
 // Bài đang phân tích dở trên máy này. kept: bài dở của máy khác đã nhận, giữ nguyên nếu máy này không có gì mới.
 async function currentJob(kept){
  if(state.lesson)return null;
  const g=genPreview&&sameGeneration(genPreview)?genPreview:null,m=mode(),text=m==='read'?$('sourceText').value:'';let own=null;
  // Chỉ tính khi đang có phiên phân tích; bấm "Tạo bài khác" là kết thúc phiên dù ô văn bản còn chữ cũ.
  if(g&&(m!=='read'||text.trim()&&text.length<=15000)){const c=await LocalEngine.loadCheckpoint({mode:m,text,jobId:g.jobId});if(c&&(m==='read'?Object.keys(c.results||{}).length:c.plan))own={mode:m,text,topic:m==='read'?$('topic').value:c.topic,step:state.step,jobId:g.jobId,results:c.results||{},used:[...(c.used||[])].sort(),...(m==='read'?{exercises:c.exercises||[]}:{plan:c.plan}),size:c.size||4,at:c.at||0,by:c.by||null};}
  const same=SyncMerge.sameJob(own,kept);
  if(!own)return kept&&!(kept.mode==='read'&&kept.text!==(draftOf()?.text??''))?kept:null;
  if(same&&!g?.running)for(const k of ['topic','step','jobId'])own[k]=kept[k];
  return {...own,run:g?.running?{...Resume.device(),at:g.tick??=Date.now()}:same&&kept.run&&kept.run.id!==Resume.device().id?kept.run:null};
 }
 const draftOf=()=>{try{const d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(typeof d?.text==='string')return {text:d.text,topic:typeof d.topic==='string'?d.topic:'',source:d.source||null,at:Number.isFinite(d.at)?d.at:0};}catch{}};
 async function snapshot(kept){
  const lib=await LocalEngine.loadLib(),job=await currentJob(kept);save();
  const {furigana,...progress}=clone({readAt:0,otherLesson:null,...state});const draft=draftOf();let drill={};try{drill=JSON.parse(localStorage.getItem(DRILL)||'{}')||{};}catch{}
  return {progress:{progress,drill:{history:{},counts:{},...drill},draft,job:state.lesson?null:clone(job)},library:clone({format:'nihongo-library-v1',grammar:lib.grammar,known_vocab:lib.known_vocab,sources:lib.sources||[],imports:lib.imports||[]})};
 }
 // Đang phân tích bằng AI vẫn đồng bộ được (gửi tiến độ), miễn là không phải thay bài ngay dưới tay AI.
 const analysing=()=>genPreview?.running===true&&!reanalysisBusy&&!recognition;
 const busy=()=>!canChangeToday()&&!analysing()||GrammarDrill.busy();
 const harmless=n=>!n.progress||!n.progress.progress.lesson&&n.progress.progress.step===state.step&&(n.progress.draft?.text??'')===(draftOf()?.text??'')&&(!n.progress.job||n.progress.job.mode===mode());
 const typing=()=>{const a=document.activeElement;return !!a&&!a.closest('#sync')&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&!['radio','checkbox','button'].includes(a.type);};

 const LESSON=['revealed','answers','feedback'];
 async function applyDocs(next){
  const quiet=analysing();if(next.progress)watching=next.progress.job?.run&&next.progress.job.run.id!==Resume.device().id?next.progress.job.run:null;let redraw=!next.progress||view!=='study',opened=null,resumed='';const job=next.progress?.job;
  if(job)await LocalEngine.saveCheckpoint(job);
  if(next.progress){
   const before={step:state.step,lesson:state.lesson,id:state.lesson?.vocabId,view:clone(Object.fromEntries(LESSON.map(k=>[k,state[k]??null])))};
   if(next.progress.draft)localStorage.setItem(DRAFT_KEY,JSON.stringify(next.progress.draft));
   state=upgradeState({...next.progress.progress,furigana:state.furigana});
   // Bài không đổi: giữ nguyên đối tượng cũ để không vẽ lại trang khi đang đọc.
   const same=!!state.lesson&&SyncMerge.eq(state.lesson,before.lesson);if(same)state.lesson=before.lesson;
   answers=state.answers;localStorage.setItem(DRILL,JSON.stringify(next.progress.drill));
   initDay();const kept=same&&state.lesson===before.lesson&&state.step===before.step;if(!kept)pauseStudy();
   redraw=!kept||LESSON.some(k=>!SyncMerge.eq(state[k]??null,before.view[k]))||view!=='study';
   if(state.lesson&&state.lesson.vocabId!==before.id&&state.readBy&&state.readBy.id!==Resume.device().id)opened=state.readBy.name;
   GrammarDrill.reload();
  }
  if(next.library)await LocalEngine.replaceLibrary(next.library);
  if(quiet){await loadLibrary();return;}
  if(state.lesson&&genPreview)resetGenerationPreview();
  await loadLibrary();chooseFocus();if(job)redraw=true;if(redraw){renderStudy();restoreReadingDraft();$('topic').value=state.studyTopics[mode()]||(mode()==='read'?$('topic').value:'');}else{Resume.render();timer();}
  if(next.library&&state.lesson)ensureVocab(state.lesson,true);
  if(view==='history')renderHistory();if(view==='vocabulary')renderNotebook();if(view==='library')renderLibrary();
  if(job){
   try{resumed=await resumeAnalysis(job);}catch(e){console.error(e);}
   const total=genPreview?.total||0,done=genPreview?.items.length||0,other=job.run&&job.run.id!==Resume.device().id&&Date.now()-job.run.at<STALL_MS?job.run.name:'',from=job.by&&job.by.id!==Resume.device().id?' trên '+job.by.name:'';
   if(resumed==='full')toast('Đã mở bài vừa phân tích xong'+from+'.');
   else if(resumed)$('status').textContent=other?`${other} đang phân tích: ${done}/${total} câu. Các câu mới sẽ tự hiện ở đây.`:`Đã phân tích ${done}/${total} câu${from}. Bấm Tiếp tục phân tích để làm nốt ${total-done} câu.`;
   if(resumed==='new')toast(`Đã mở bài đang phân tích dở${from}: ${done}/${total} câu.`);
  }
  if(opened)toast('Đã mở bài đang đọc trên '+opened+'.');
 }

 async function run(auto){
  for(let attempt=0;attempt<4;attempt++){
   const base={},pending={};for(const k of DOCS){base[k]=await get('base:'+k);pending[k]=await get('pending:'+k);}
   const target=link,remote=await call(target,{action:'read',have:Object.fromEntries(DOCS.map(k=>[k,pending[k]?.rev||base[k]?.rev]))});
   // Lần ghi trước đã tới nơi nhưng mất phản hồi (kể cả khi máy khác đã lưu tiếp lên trên): nhận nó làm mốc, tránh cộng hai lần.
   const chain=k=>[remote.files[k]?.rev,...(Array.isArray(remote.files[k]?.lineage)?remote.files[k].lineage:[])];
   for(const k of DOCS)if(pending[k]&&chain(k).includes(pending[k].rev)){base[k]=pending[k];await put({['base:'+k]:base[k],['pending:'+k]:undefined});}
   const need=DOCS.filter(k=>remote.files[k]?.same&&remote.files[k].rev!==base[k]?.rev);if(need.length)throw fail('SERVER');
   if(link!==target)return;if(busy())throw fail('WAIT');
   const got={};for(const k of DOCS){const f=remote.files[k];if(f&&!f.same)got[k]=await open(k,f.data);}
   const local=await snapshot(base.progress?.data?.job),next={},bases={};
   for(const k of DOCS){
    const f=remote.files[k];if(!f){bases['base:'+k]=undefined;continue;}
    const data=f.same?base[k].data:got[k],b=base[k]?.data;
    const mine=local[k];if(k==='progress'&&untouchedToday(b)&&!SyncMerge.eq(data,b))delete mine.progress.days[today()];
    const merged=SyncMerge[k](b,mine,data);if(!SyncMerge.eq(merged,local[k]))next[k]=merged;
    bases['base:'+k]={rev:f.rev,data,lineage:chain(k).slice(1),z:f.same?!!base[k].z:SyncPack.packed(f.data)};
   }
   if(Object.keys(next).length){if(auto&&typing()||analysing()&&!harmless(next))throw fail('WAIT');await applyDocs(next);}
   await put({...bases,...Object.fromEntries(DOCS.map(k=>['pending:'+k,undefined]))});
   const now=await snapshot(next.progress?next.progress.job:local.progress.job),files={},sent={};
   watching=now.progress.job?.run&&now.progress.job.run.id!==Resume.device().id?now.progress.job.run:null;Resume.render();
   for(const k of DOCS){const b=bases['base:'+k];if(b&&SyncMerge.eq(b.data,now[k])&&(b.z||!SyncPack.ok))continue;const rev=newRev();const lineage=b?[b.rev,...b.lineage].slice(0,200):[];files[k]={base:b?.rev||null,rev,lineage,data:await SyncPack.pack(now[k]),device:link.device};sent[k]={rev,data:now[k],lineage,z:SyncPack.ok};}
   if(Object.keys(files).length){
    await put(Object.fromEntries(Object.entries(sent).map(([k,v])=>['pending:'+k,v])));
    try{await call(target,{action:'write',files});}catch(e){if(e.code==='CONFLICT'){await new Promise(r=>setTimeout(r,300+Math.random()*900));continue;}throw e;}
    await put(Object.fromEntries(Object.entries(sent).flatMap(([k,v])=>[['base:'+k,v],['pending:'+k,undefined]])));
   }
   if(link===target){link.name=remote.name||link.name;link.last=Date.now();saveLink();}
   return;
  }
  throw fail('CONFLICT');
 }
 function sync(auto=false){
  if(!link||!endpoint)return Promise.resolve();if(otherTab){message='App đang mở ở tab khác. Tab đó phụ trách đồng bộ; muốn dùng tab này, hãy đóng tab kia rồi tải lại trang.';bad=false;render();return Promise.resolve();}
  if(running)return running;lastTry=Date.now();message='Đang đồng bộ…';bad=false;
  running=(async()=>{try{await run(auto);message='';}catch(e){if(!e.code)console.error(e);message=e.code?e.message:'Không đồng bộ được: '+e.message;bad=!['WAIT','BUSY','CONFLICT','OFFLINE'].includes(e.code);}finally{running=null;render();}})();
  render();return running;
 }
 // Vừa mở bài mới, đổi bài hoặc dán văn bản: gửi sớm để thiết bị khác thấy ngay.
 let soonTimer;function soon(ms=4000){if(!link||!endpoint||otherTab)return;clearTimeout(soonTimer);soonTimer=setTimeout(async()=>{if(running)await running;if(await changed())sync(true);},ms);}
 async function changed(){if(!link)return false;const b0=await get('base:progress'),s=await snapshot(b0?.data?.job);for(const k of DOCS){const b=k==='progress'?b0:await get('base:'+k);if(!b||!SyncMerge.eq(b.data,s[k]))return true;}return false;}

 async function connect(){
  const button=el('syncConnect');button.disabled=true;message='Đang kiểm tra thư mục…';bad=false;note();
  try{
   const target=parseFolder(el('syncUrl').value),seen=await call(target,{action:'read',have:{}}),file=seen.files.progress;
   if(busy())throw fail('WAIT');
   if(file){
    const p=(await open('progress',file.data)).progress,when=new Date(file.savedAt),n=x=>Object.keys(x||{}).length;
    if(!confirm(`Thư mục "${seen.name}" đã có dữ liệu học: ${n(p.days)} ngày, ${n(p.newVocab)} từ trong sổ${Number.isNaN(+when)?'':', lưu lần cuối '+when.toLocaleString('vi-VN')}.\n\nGộp với dữ liệu trên máy này? Nếu đây không phải dữ liệu của bạn, hãy bấm Hủy.`)){message='Đã hủy kết nối.';return;}
   }
   await forget();await put({backup:{at:Date.now(),docs:await snapshot()}});
   link={...target,name:seen.name,device:Resume.device().name,last:0};saveLink();message='';render();await sync();
  }catch(e){message=e.message;bad=true;}finally{button.disabled=false;note();}
 }
 async function disconnect(){if(!confirm('Ngắt đồng bộ trên máy này? Dữ liệu trên máy và trên Drive đều được giữ nguyên.'))return;if(running)await running;link=null;saveLink();await forget();message='Đã ngắt kết nối trên máy này.';bad=false;render();}
 async function restore(){
  const b=await get('backup');if(!b)return;if(!confirm(`Đưa máy này về dữ liệu trước khi kết nối (${new Date(b.at).toLocaleString('vi-VN')})? Đồng bộ trên máy này sẽ ngắt; dữ liệu trên Drive không đổi.`))return;
  if(running)await running;if(busy()){message=MESSAGES.WAIT;render();return;}
  link=null;saveLink();await forget();await applyDocs(clone(b.docs));message='Đã khôi phục dữ liệu trước khi kết nối.';bad=false;render();
 }
 const url=()=>'https://drive.google.com/drive/folders/'+link.folder+(link.resourceKey?'?resourcekey='+encodeURIComponent(link.resourceKey):'');
 function note(){const s=el('syncStatus');s.textContent=message;s.classList.toggle('sync-bad',bad);}
 async function render(){
  el('syncOff').hidden=!!endpoint;el('syncSetup').hidden=!endpoint||!!link;el('syncOn').hidden=!endpoint||!link;
  if(link){el('syncFolder').textContent=link.name||'Thư mục Google Drive';el('syncOpen').href=url();el('syncLast').textContent=link.last?'Đồng bộ lần cuối: '+new Date(link.last).toLocaleString('vi-VN'):'Chưa đồng bộ lần nào';el('syncDot').className='sync-dot'+(running?' busy':bad?' bad':link.last?' ok':'');el('syncNow').disabled=!!running;}
  const fab=el('syncFab');fab.hidden=!endpoint;fab.classList.toggle('busy',!!running);fab.classList.toggle('bad',!!link&&!running&&bad);fab.setAttribute('aria-busy',String(!!running));
  fab.title=!link?'Đồng bộ (chưa kết nối thư mục)':running?'Đang đồng bộ…':'Đồng bộ ngay'+(link.last?' · lần cuối '+new Date(link.last).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'');
  note();let b=null;try{b=await get('backup');}catch{}el('syncRestore').hidden=!b||!endpoint;
 }
 let toastTimer,announced=0;
 function toast(text,problem=false){announced=Date.now();const t=el('syncToast');clearTimeout(toastTimer);t.textContent=text;t.classList.toggle('bad',problem);t.classList.add('show');toastTimer=setTimeout(()=>{t.classList.remove('show');toastTimer=setTimeout(()=>t.textContent='',250);},problem?6000:2500);}
 // Nút nổi: đã kết nối thì đồng bộ ngay tại chỗ, chưa kết nối thì đưa tới ô dán link.
 async function quick(){
  if(!link){setView('sync');window.scrollTo({top:0});el('syncUrl').focus({preventScroll:true});toast('Dán link thư mục Google Drive để bắt đầu.');return;}
  if(el('syncFab').dataset.waiting)return;el('syncFab').dataset.waiting='1';
  const from=Date.now();
  // Đã có thông báo cụ thể hơn (vừa mở bài từ máy khác) thì không đè lên.
  try{if(running)await running;await sync();if(message||announced<from)toast(message||'✓ Đã đồng bộ',!!message);}finally{delete el('syncFab').dataset.waiting;}
 }
 el('syncFab').onclick=quick;
 el('syncConnect').onclick=connect;el('syncUrl').onkeydown=e=>{if(e.key==='Enter')connect();};
 el('syncNow').onclick=()=>sync();el('syncDisconnect').onclick=disconnect;el('syncRestore').onclick=restore;
 el('syncCopy').onclick=async()=>{try{await navigator.clipboard.writeText(url());message='Đã sao chép link. Dán link này vào tab Đồng bộ trên thiết bị khác.';}catch{message=url();}bad=false;note();};
 render();
 if(endpoint){
  // Chỉ một tab được đồng bộ, vì mỗi tab giữ tiến độ riêng trong bộ nhớ.
  const start=()=>{setTimeout(()=>sync(true),1200);
   setInterval(async()=>{if(!link||document.hidden||running)return;Resume.render();const since=Date.now()-lastTry;const watch=watching&&Date.now()-watching.at<STALL_MS;if(since>=PULL_MS||watch&&since>=WATCH_MS||since>=PUSH_MS&&await changed())sync(true);},15000);
   document.addEventListener('visibilitychange',async()=>{if(!link||running)return;if(document.hidden){if(await changed())sync(true);}else if(Date.now()-lastTry>10000)sync(true);});
   el('sourceText').addEventListener('input',()=>soon(8000));
   window.addEventListener('online',()=>sync(true));};
  if(navigator.locks)navigator.locks.request('nihongo-sync:'+SCOPE,{ifAvailable:true},lock=>{if(!lock){otherTab=true;if(link)sync(true);return;}start();return new Promise(()=>{});});else start();
 }
 return {sync,soon,parseFolder,changed,get linked(){return !!link;},get analysingOn(){return watching&&Date.now()-watching.at<STALL_MS?watching.name:'';}};
})();
