'use strict';
const $=id=>document.getElementById(id), modes=['read','speak','translate'], names=['Luyện đọc','Luyện nói','Luyện dịch'], descs=['Đọc văn bản tiếng Nhật, tự hiểu nội dung rồi kiểm tra bản dịch.','Đọc thành tiếng và nhập vai trong hội thoại tiếng Nhật.','Dịch Việt → Nhật và Nhật → Việt, đối chiếu lời giải.'];
const SCOPE='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':';
const KEY=SCOPE+'progress', APP_VERSION='1.2.53', DRAFT_KEY=SCOPE+'draft';
let backendReady=false, isCloud=false, docSupport=false;
function validLesson(l){return !!l && l.pending!==true && Array.isArray(l.sentences) && l.sentences.length>0 && l.sentences.every(x=>x && typeof x.ja==='string' && x.ja.trim() && typeof x.vi==='string' && Array.isArray(x.grammar)) && Array.isArray(l.exercises);}
function today(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function parseDate(s){let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
function dayMilliseconds(d){const old=Number.isFinite(d?.seconds)?Math.max(0,Math.floor(d.seconds*1000)):0;return Math.max(old,Number.isFinite(d?.studyMs)?Math.max(0,Math.floor(d.studyMs)):0);}
let savedRaw=null;   // bản lưu mà tab này đã biết; khác đi nghĩa là tab khác vừa ghi
function readLocal(){try{savedRaw=localStorage.getItem(KEY);return JSON.parse(savedRaw)||{}}catch{return {}}}
// The storage namespace is deliberately independent of the app version.
function upgradeState(x){
    const y=Object.assign({days:{},step:0,lesson:null,lessonStep:-1,focusCounts:{},furigana:true,newVocab:{},ignoredVocab:{},vocabLessonSeq:0},x);
    y.studyMode=y.studyMode==='free'?'free':'ordered';y.answers??={};y.feedback??={};y.savedLessons??={};y.studyTopics??={};
    // Migrate previously stored whole seconds without changing the storage namespace.
    for(const d of Object.values(y.days||{})){if(d&&typeof d==='object'){d.studyMs=dayMilliseconds(d);d.seconds=Math.floor(d.studyMs/1000);d.complete=d.seconds>=300;}}
    y.schemaVersion=3;return y;
}
let state=upgradeState(readLocal());
const CONFIG_KEY=SCOPE+'config';
const emptyConfig=()=>({provider:'gemini',model:'gemini-3.8-flash',key:'',autoFallback:true});
function parseConfig(raw){const c=JSON.parse(raw||'{}');return {provider:'gemini',model:LocalEngine.MODEL_LIST.includes(c?.model)?c.model:LocalEngine.MODEL_LIST[0],key:typeof c?.key==='string'?c.key:'',autoFallback:c?.autoFallback!==false};}
function loadConfig(){try{return parseConfig(localStorage.getItem(CONFIG_KEY));}catch{return emptyConfig();}}
let config=loadConfig();
let library={grammar:[],sources:[],imports:[],vocabCount:0}, focus=[],running=false, view='study', date=today(), clockSample=null, answers=state.answers, recognition=null;
// Mở app ở nhiều tab: mỗi tab giữ một bản trong bộ nhớ. Trước khi ghi, gộp phần tab khác đã lưu để không đè mất.
function takeOtherTab(){
 let raw;try{raw=localStorage.getItem(KEY);}catch{return false;}
 if(!raw||raw===savedRaw)return false;
 let theirs,base;try{theirs=upgradeState(JSON.parse(raw));}catch{return false;}try{base=savedRaw?upgradeState(JSON.parse(savedRaw)):undefined;}catch{}
 const lesson=state.lesson,step=state.lessonStep,merged=upgradeState(SyncMerge.state(base,{...state,answers},theirs));
 if(SyncMerge.eq(merged.lesson,lesson))merged.lesson=lesson;state=merged;answers=state.answers;savedRaw=raw;
 return state.lesson!==lesson||state.lessonStep!==step?'lesson':'data';
}
function showOtherTab(change){
 if(!change)return;if(change==='lesson'){pauseStudy();if(state.lesson&&genPreview)resetGenerationPreview();}
 initDay();chooseFocus();if(change==='lesson'){renderStudy();restoreReadingDraft();}else{Resume.render();timer();if(state.lesson&&view==='study')renderLessonVocab();}
 if(view==='history')renderHistory();if(view==='vocabulary')renderNotebook();
}
function save(){const change=takeOtherTab();if(change&&!document.hidden)queueMicrotask(()=>showOtherTab(change));state.answers=answers;try{const raw=JSON.stringify(state);localStorage.setItem(KEY,raw);savedRaw=raw;$('storageNotice').hidden=true;}catch(e){$('storageNotice').hidden=false;$('storageNotice').textContent='Không lưu được tiến độ: '+e.message+'. Hãy xuất bản sao lưu trước khi đóng trang.';}}
function clearActive(){state.readAt=0;state.lesson=null;state.lessonStep=-1;state.revealed=false;answers={};state.feedback={};}
function storeActive(){if(state.lesson&&state.lessonStep>=0)state.savedLessons[modes[state.lessonStep%3]]={lesson:state.lesson,revealed:!!state.revealed,answers,feedback:state.feedback};}
function stepForSkill(step,skill){return step-step%3+modes.indexOf(skill);}
function loadActive(step,keep){if(state.lessonStep===step&&state.lesson)return;const old=state.lessonStep>=0?modes[state.lessonStep%3]:null, target=modes[step%3];if(state.lesson&&old===target){state.lessonStep=step;return;}if(keep)storeActive();clearActive();if(keep&&state.savedLessons[target]){const slot=state.savedLessons[target];delete state.savedLessons[target];if(validLesson(slot.lesson)){state.lesson=slot.lesson;state.lessonStep=step;state.revealed=slot.revealed;answers=slot.answers||{};state.feedback=slot.feedback||{};}}}
function canChangeToday(){return !reanalysisBusy&&!$('generate').disabled&&!$('uploadReading').disabled&&!recognition;}

// Ordered mode remains compatible with v1.0 day records. Free mode can select any skill.
function nextDayRecord(previous,policy='ordered'){
    if(!previous)return {step:0,seconds:0,studyMs:0,complete:false};
    const eligible=previous.seconds>=300||previous.choicePending===true;
    const choice=previous.seconds>=300?previous.nextChoice:null;
    let step=previous.step;
    if(eligible&&policy==='free'&&previous.seconds>=300&&modes.includes(previous.nextSkill))return {step:stepForSkill(step,previous.nextSkill),seconds:0,studyMs:0,complete:false,choicePending:false};
    if(eligible&&choice==='advance')step++;
    return {step,seconds:0,studyMs:0,complete:false,choicePending:eligible&&choice!=='stay'&&choice!=='advance'};
}
function applyDayChoice(day,choice){
    if(choice!=='stay'&&choice!=='advance')return false;
    if(day.choicePending===true&&day.seconds===0){if(choice==='advance')day.step++;day.choicePending=false;return true;}
    if(day.seconds>=300){day.nextChoice=choice;return true;}
    return false;
}
function syncDayStep(){
    state.step=state.days[date].step;
    loadActive(state.step,state.studyMode==='free');
}
function initDay(){
    const t=today();
    if(!state.days[t]){const prev=Object.keys(state.days).filter(x=>x<t).sort().pop();state.days[t]=nextDayRecord(prev?state.days[prev]:null,state.studyMode);}
    date=t;syncDayStep();save();
}
initDay(); const mode=()=>modes[state.step%3];
let recoveredBroken=false;
if(state.lesson&&!validLesson(state.lesson)){const broken=state.lesson;try{if(broken.sourceText&&!localStorage.getItem(DRAFT_KEY))localStorage.setItem(DRAFT_KEY,JSON.stringify({text:broken.sourceText}));localStorage.setItem('nihongo-recovery-v06',JSON.stringify(broken));}catch{}state.lesson=null;state.lessonStep=-1;state.revealed=false;recoveredBroken=true;save();}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function ruby(s){return safe(FuriRules.correct(s)).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>')}
function plain(s){return String(s??'').replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'$1')}
function jp(s){return /[\u3040-\u30ff\u3400-\u9fff]/.test(s||'')}
function fmt(n){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function showAITrace(a){if(!a)return;const events=(a.events||[]).map(e=>`${e.model} · ${e.code}${e.skipped?' (đang chờ)':''}`);$('aiRuntime').hidden=false;$('aiRuntime').textContent=(a.model?`AI: ${a.model}${a.model!==a.primary?' (dự phòng)':''}`:'AI: yêu cầu chưa thành công')+(events.length?' | '+events.join(' → '):'');}
async function api(path,data){try{let j=await LocalEngine.api(path,data);showAITrace(j._ai);delete j._ai;return j;}catch(e){showAITrace(e.aiTrace);throw e;}}
// Daily focus belongs to the local calendar day, not the page load or skill.
// Keep the same IDs across reloads, new lessons, and library imports. Only fill
// missing slots if the library changes. Never overwrite an in-progress lesson.
function dailyFocus(rows,days,day,counts={},random=Math.random){
    const ids=[...new Set(rows.map(g=>g.id).filter(id=>typeof id==='string'&&id))];
    const available=new Set(ids),limit=Math.min(5,ids.length);
    if(!limit)return [];
    const saved=Array.isArray(days[day]?.dailyFocus)?days[day].dailyFocus:[];
    const selected=[...new Set(saved.filter(id=>available.has(id)))].slice(0,limit);
    if(selected.length===limit)return selected;
    const previous=Object.keys(days).filter(d=>d<day&&Array.isArray(days[d]?.dailyFocus)&&days[d].dailyFocus.length).sort().pop();
    const recent=new Set(previous?days[previous].dailyFocus:[]);
    const candidates=ids.filter(id=>!selected.includes(id));
    // Fisher–Yates avoids the bias of sorting with a random comparator.
    for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
    const count=id=>Number.isFinite(counts[id])?counts[id]:0;
    // Stable sort retains random tie order; prefer not repeating yesterday's group.
    candidates.sort((a,b)=>Number(recent.has(a))-Number(recent.has(b))||count(a)-count(b));
    return [...selected,...candidates.slice(0,limit-selected.length)];
}
function chooseFocus(){
    const d=state.days[date];
    focus=dailyFocus(library.grammar,state.days,date,state.focusCounts);
    // A not-yet-loaded/empty library must not erase a saved daily selection.
    if(d&&focus.length&&JSON.stringify(d.dailyFocus)!==JSON.stringify(focus)){d.dailyFocus=[...focus];save();}
    renderFocus();
}
// Reading uses the actual per-sentence grammar, not today's focus selection.
function readingGrammarList(rows){
 const found=new Map();
 for(const s of rows||[]){const text=typeof s.original==='string'?s.original:plain(s.ja||'');
  for(const g of s.grammar||[]){if(!g||typeof g.pattern!=='string'||!g.pattern.trim())continue;
   const pattern=GrammarGuard.vi(g.pattern).trim(),key=pattern.normalize('NFKC').replace(/\s+/g,'');
   const verified=typeof g.evidence==='string'&&!!g.evidence.trim()&&text.includes(g.evidence.trim());
   if(!found.has(key))found.set(key,{pattern,source:g.source||'',meaning:g.meaning||'',verified});else if(verified){const old=found.get(key);if(!old.verified)found.set(key,{pattern,source:g.source||'',meaning:g.meaning||'',verified});}
  }
 }return [...found.values()];
}
function readingGrammarHtml(rows){return readingGrammarList(rows).map(g=>`<span class="chip" title="${safe(g.meaning)}${g.verified?'':' · Bài cũ: chưa có trích dẫn kiểm chứng'}">${GrammarLink.name(g.pattern,g.source)}${g.verified?'':' (chưa kiểm chứng)'}</span>`).join('');}
function renderReadingGrammar(rows,total,complete,lesson=false){
 const list=readingGrammarList(rows), target=$(lesson?'lessonGrammarList':'focus'), desc=$(lesson?'lessonGrammarDesc':'focusDesc');
 desc.textContent=(complete?'Tổng hợp toàn bài':rows.length?`Đã phân tích ${rows.length}/${total||rows.length} câu; danh sách cập nhật khi có kết quả mới`:'Chưa phân tích bài; AI sẽ đối chiếu toàn bộ kho ngữ pháp')+' · '+list.length+' mẫu khác nhau. Bao gồm mẫu bổ sung ngoài kho.';
 target.innerHTML=readingGrammarHtml(rows)||`<span class="muted">${rows.length?'Chưa nhận diện được mẫu ngữ pháp có căn cứ trong các câu đã phân tích.':'Danh sách sẽ xuất hiện khi AI hoàn thành câu đầu tiên.'}</span>`;
}
function readUsedIds(l){const ids=new Set(library.grammar.map(g=>g.id));return [...new Set((l.sentences||[]).flatMap(s=>(s.grammar||[]).filter(g=>g.evidence&&ids.has(g.source)).map(g=>g.source)))];}
function renderFocus(rows=[],total=0,complete=false){
 const read=mode()==='read',button=$('rerollFocus');
 $('focusTitle').textContent=read?'Ngữ pháp trong bài':'Ngữ pháp trọng tâm';
 if(button){button.hidden=read;button.disabled=read||!canChangeToday();}
 if(read){renderReadingGrammar(rows,total,complete);return;}
 $('focusDesc').textContent='Tự chọn ngẫu nhiên mỗi ngày, ưu tiên mẫu ít gặp và hạn chế lặp nhóm ngày trước. Bấm biểu tượng xáo trộn để chọn lại nhóm ngữ pháp.';
 $('focus').innerHTML=focus.map(id=>{let x=library.grammar.find(r=>r.id===id);return x?`<span class="chip" title="${safe(x.meaning)}">${GrammarLink.name(x.pattern,x.id)}</span>`:''}).join('')||'<span class="muted">Chưa có danh mục.</span>';
}
function rerolledFocus(rows,days,day,counts,current,random=Math.random){
 const ids=[...new Set(rows.map(g=>g.id).filter(id=>typeof id==='string'&&id))],limit=Math.min(5,ids.length);
 if(!limit||ids.length<=limit)return [];
 const previous=Object.keys(days||{}).filter(d=>d<day&&Array.isArray(days[d]?.dailyFocus)&&days[d].dailyFocus.length).sort().pop();
 const recent=new Set(previous?days[previous].dailyFocus:[]),old=new Set(current||[]);
 const count=id=>Number.isFinite(counts?.[id])?counts[id]:0;
 const shuffleAndRank=items=>{
  const out=[...items];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  out.sort((a,b)=>Number(recent.has(a))-Number(recent.has(b))||count(a)-count(b));
  return out;
 };
 const fresh=shuffleAndRank(ids.filter(id=>!old.has(id))),selected=fresh.slice(0,limit);
 if(selected.length<limit)selected.push(...shuffleAndRank(ids.filter(id=>old.has(id))).slice(0,limit-selected.length));
 return selected;
}
function rerollFocus(){
 if(mode()==='read'||state.lesson||!canChangeToday()||state.days[date]?.choicePending)return;
 const next=rerolledFocus(library.grammar,state.days,date,state.focusCounts,focus);
 if(!next.length){$('status').textContent=library.grammar.length?'Kho ngữ pháp cần ít nhất 6 mẫu khác nhau để có thể chọn một nhóm mới.':'Kho ngữ pháp chưa có dữ liệu để chọn.';return;}
 focus=next;state.days[date].dailyFocus=[...next];resetGenerationPreview();save();renderFocus();
 $('status').textContent=`Đã chọn lại ${next.length} mẫu ngữ pháp. Bài mới sẽ sử dụng nhóm này.`;
}
$('rerollFocus').onclick=rerollFocus;
async function loadLibrary(){try{library=await api('library');if(GrammarSlide.use((await LocalEngine.loadLib()).known_vocab))GrammarView.reset();chooseFocus();syncGenerationPreview();renderLibrary();GrammarLink.refresh();backendReady=true;isCloud=true;docSupport=false;$('cloudNotice').hidden=false;$('readingFile').accept='.txt,.docx';$('readingFileStatus').textContent='TXT, DOCX · tối đa 10 MB. DOC: lưu thành DOCX trước.';if(view==='vocabulary')renderNotebook();}catch(e){backendReady=false;$('status').textContent='Không mở được kho học: '+e.message;}}
$('importPack').onchange=async()=>{const f=$('importPack').files?.[0];$('importPack').value='';if(!f)return;try{if(f.size>25*1024*1024)throw Error('File kho học quá lớn.');const r=await LocalEngine.importPack(JSON.parse(await f.text()));await loadLibrary();$('importStatus').textContent=`Đã nhập ${r.grammar} mục ngữ pháp và ${r.vocab} mục từ vựng trên trình duyệt này.`;if(state.lesson)await ensureVocab(state.lesson,true);}catch(e){$('importStatus').textContent=e.message;}};
$('exportPack').onclick=async()=>{try{const l=await LocalEngine.loadLib();const u=URL.createObjectURL(new Blob([JSON.stringify(l)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='nihongo-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){$('importStatus').textContent=e.message;}};
function renderSkillChoice(){
    const d=state.days[date],pending=d.choicePending===true,eligible=d.seconds>=300,free=state.studyMode==='free';
    $('studyPolicy').value=state.studyMode;$('freeToday').hidden=!free;$('skillChoice').hidden=free||!(pending||eligible);$('freeTomorrow').hidden=!free||!eligible;
    const busy=!canChangeToday();$('studyPolicy').disabled=busy;
    for(const b of document.querySelectorAll('[data-today-skill]')){const selected=!pending&&b.dataset.todaySkill===modes[d.step%3];b.classList.toggle('primary',selected);b.classList.toggle('secondary',!selected);b.setAttribute('aria-pressed',String(selected));b.disabled=busy;}
    for(const b of document.querySelectorAll('[data-next-skill]')){const selected=d.nextSkill===b.dataset.nextSkill;b.classList.toggle('primary',selected);b.classList.toggle('secondary',!selected);b.setAttribute('aria-pressed',String(selected));b.disabled=!eligible;}
    $('freeTodayNote').textContent=pending?'Chọn kỹ năng để bắt đầu hôm nay.':'Tự chọn một trong ba kỹ năng. Đổi kỹ năng vẫn giữ bài đang làm và thời gian đã học.';
    $('freeTomorrowNote').textContent=d.nextSkill?'Đã chọn: ngày học tiếp theo '+names[modes.indexOf(d.nextSkill)].toLowerCase()+'.':'Đã đủ 5 phút. Chọn bất kỳ kỹ năng nào cho ngày học tiếp theo.';
    const current=names[d.step%3],next=names[(d.step+1)%3];
    $('skillChoiceTitle').textContent=pending?'Chọn kỹ năng hôm nay':'Chọn kỹ năng ngày mai';$('staySkill').textContent='Tiếp tục '+current.toLowerCase();$('advanceSkill').textContent='Chuyển sang '+next.toLowerCase();
    for(const [id,choice] of [['staySkill','stay'],['advanceSkill','advance']]){const b=$(id),selected=!pending&&d.nextChoice===choice;b.classList.toggle('primary',selected);b.classList.toggle('secondary',!selected);b.setAttribute('aria-pressed',String(selected));b.disabled=busy;}
    $('skillChoiceNote').textContent=pending?'Bạn đã đủ điều kiện ở ngày học trước. Chọn một kỹ năng để bắt đầu hôm nay.':d.nextChoice==='stay'||d.nextChoice==='advance'?'Đã lưu: ngày học tiếp theo '+(d.nextChoice==='stay'?current.toLowerCase():next.toLowerCase())+'. Có thể đổi lựa chọn trước ngày mới.':'Đã đủ 5 phút. Chọn trước cho ngày mai hoặc quyết định vào ngày học tiếp theo.';
}
function pauseStudy(){running=false;clockSample=null;}
function refreshSkill(){running=false;clockSample=null;syncDayStep();save();chooseFocus();renderStudy();restoreReadingDraft();$('topic').value=state.studyTopics[mode()]|| (mode()==='read'?$('topic').value:'');}
function chooseSkill(choice){if(today()!==date||state.studyMode!=='ordered'||!canChangeToday())return;const d=state.days[date],pending=d.choicePending===true;if(!applyDayChoice(d,choice))return;if(pending)refreshSkill();else{save();timer();}}
$('staySkill').onclick=()=>chooseSkill('stay');$('advanceSkill').onclick=()=>chooseSkill('advance');
$('studyPolicy').onchange=()=>{if(!canChangeToday()||today()!==date){timer();return;}const policy=$('studyPolicy').value;if(policy===state.studyMode)return;const d=state.days[date];if(policy==='free'){if(d.seconds>=300&&['stay','advance'].includes(d.nextChoice))d.nextSkill=modes[(d.step+(d.nextChoice==='advance'?1:0))%3];delete d.nextChoice;}else{if(d.seconds>=300&&d.nextSkill===modes[d.step%3])d.nextChoice='stay';else if(d.seconds>=300&&d.nextSkill===modes[(d.step+1)%3])d.nextChoice='advance';delete d.nextSkill;}state.studyMode=policy;save();renderStudy();};
for(const b of document.querySelectorAll('[data-today-skill]'))b.onclick=()=>{if(state.studyMode!=='free'||today()!==date||!canChangeToday())return;const d=state.days[date],skill=b.dataset.todaySkill;if(!modes.includes(skill))return;if(!d.choicePending&&skill===mode())return;timer();state.studyTopics[mode()]=$('topic').value;d.step=stepForSkill(d.step,skill);d.choicePending=false;refreshSkill();};
for(const b of document.querySelectorAll('[data-next-skill]'))b.onclick=()=>{const d=state.days[date];if(state.studyMode!=='free'||today()!==date||d.seconds<300||!modes.includes(b.dataset.nextSkill))return;d.nextSkill=b.dataset.nextSkill;save();timer();};
// Only count observed, foreground study time; never infer activity from elapsed wall time
// while the tab was closed, suspended, hidden or the device was asleep.
const MAX_CLOCK_GAP_MS=2200;
function clockEligible(){return !!(state.days[date]&&!state.days[date].choicePending&&running&&view==='study'&&state.lesson&&state.lessonStep===state.step&&!document.hidden&&document.hasFocus());}
function addStudyTime(ms){
    if(!(ms>0))return;
    const d=state.days[date];if(!d)return;
    d.studyMs=dayMilliseconds(d)+Math.floor(ms);d.seconds=Math.floor(d.studyMs/1000);
    if(d.seconds>=300&&!d.complete){d.complete=true;for(const id of state.lesson?.focusUsed||[])state.focusCounts[id]=(state.focusCounts[id]||0)+1;}
    save();
}
function takeClockSample(ending=false){
    const wall=Date.now(),end=new Date(wall);end.setHours(24,0,0,0);
    const sample={day:today(),mono:performance.now(),wall,midnight:end.getTime(),active:clockEligible()};
    const previous=clockSample;clockSample=sample;
    // Require both ends of a short interval to be active (or a foreground exit event), same local calendar day,
    // and a consistent wall clock. A date/time adjustment must not add phantom time.
    if(!previous||!previous.active||(!sample.active&&!ending)||sample.day!==date||previous.day!==date)return;
    const elapsed=sample.mono-previous.mono,wallElapsed=sample.wall-previous.wall;
    if(elapsed>0&&elapsed<=MAX_CLOCK_GAP_MS&&wallElapsed>=0&&Math.abs(wallElapsed-elapsed)<=1000){
        // Keep sub-second precision even if UI callbacks occur frequently.
        const whole=Math.floor(elapsed);if(whole>0){clockSample.mono=previous.mono+whole;addStudyTime(whole);}
        else clockSample.mono=previous.mono;
    }
}
function rollStudyDay(){
    if(today()===date)return false;
    // If we observed continuous foreground activity across local midnight, credit
    // only the portion BEFORE midnight to the old day. Never credit the new day.
    const previous=clockSample,wall=Date.now(),elapsed=previous?performance.now()-previous.mono:0;
    if(previous?.active&&previous.day===date&&clockEligible()&&elapsed>0&&elapsed<=MAX_CLOCK_GAP_MS&&wall>=previous.midnight&&Math.abs((wall-previous.wall)-elapsed)<=1000&&today(new Date(previous.wall))===date){
        addStudyTime(Math.min(elapsed,Math.max(0,previous.midnight-previous.wall)));
    }
    // End the previous day's session. Do not carry seconds or fractional time over.
    running=false;clockSample=null;
    if(recognition){try{recognition.abort();}catch{}recognition=null;}
    initDay();chooseFocus();renderStudy();restoreReadingDraft();
    $('topic').value=state.studyTopics[mode()]|| (mode()==='read'?$('topic').value:'');
    if(view==='history')renderHistory();
    return true;
}
function timer(){if(rollStudyDay())return;takeClockSample();const d=state.days[date],free=state.studyMode==='free';$('clock').textContent=fmt(d.seconds)+' / 05:00';$('bar').style.width=Math.min(d.seconds/300*100,100)+'%';$('timerStatus').textContent=d.choicePending?'Chọn kỹ năng để bắt đầu':d.complete?'✓ Đã điểm danh · '+(free?(d.nextSkill?'Ngày mai '+names[modes.indexOf(d.nextSkill)].toLowerCase():'Chọn kỹ năng ngày mai'):d.nextChoice==='stay'?'Ngày mai tiếp tục '+names[state.step%3].toLowerCase():d.nextChoice==='advance'?'Ngày mai sang '+names[(state.step+1)%3].toLowerCase():'Chọn kỹ năng ngày mai'):running&&view==='study'&&!document.hidden&&document.hasFocus()?'Đang tính giờ học':'Tạm dừng / chưa bắt đầu';$('pause').textContent=running?'Tạm dừng':'Tiếp tục học';renderSkillChoice();syncGenerationPreview();}
setInterval(timer,1000);
// Mobile browsers and sleeping PCs can suspend intervals. Re-check local date
// immediately when returning, before any new elapsed time is counted.
function resetClockOnReturn(){clockSample=null;showOtherTab(takeOtherTab());timer();}
function onClockExit(){takeClockSample(true);clockSample=null;timer();}
document.addEventListener('visibilitychange',()=>document.hidden?onClockExit():resetClockOnReturn());
window.addEventListener('focus',resetClockOnReturn);
window.addEventListener('blur',onClockExit);
window.addEventListener('pageshow',resetClockOnReturn);
function renderStudy(){let i=state.step%3;$('dateLabel').textContent=date+'  ·  '+(state.studyMode==='free'?'TỰ CHỌN':'VÒNG '+(Math.floor(state.step/3)+1));$('modeTitle').textContent=names[i];$('modeDesc').textContent=descs[i];$('cycle').innerHTML=names.map((n,j)=>`<div class="step ${i===j?'current':''}"><span>0${j+1} · ${i===j?(state.days[date].choicePending?'CHỜ CHỌN':'HÔM NAY'):'CHU KỲ'}</span><strong>${n}</strong></div>`).join('');$('readControls').hidden=i!==0;const pending=state.days[date].choicePending===true;$('controls').hidden=pending||!!state.lesson;$('lesson').hidden=pending||!state.lesson;if(state.lesson&&!pending){try{if(!validLesson(state.lesson))throw Error('Bài học đã lưu không hợp lệ');renderLesson();}catch(e){running=false;$('controls').hidden=false;$('lesson').hidden=true;$('status').textContent='Không hiển thị được bài đã lưu: '+e.message;throw e;}ensureVocab(state.lesson)}Resume.render();timer()}
function setView(v){if(v!==view&&typeof stopVocabVoice==='function')stopVocabVoice();timer();clockSample=null;view=v;document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==v);document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===v));$('pageTitle').textContent={study:'Bài học hôm nay',library:'Kho ngữ pháp',history:'Điểm danh',vocabulary:'Sổ từ mới',forms:'Các thể',grammarPractice:'Luyện ngữ pháp',dictionarySearch:'Từ điển',settings:'Cài đặt AI',sync:'Đồng bộ thiết bị'}[v];if(v==='history')renderHistory();if(v==='library')renderLibrary();if(v==='vocabulary')renderNotebook();timer()}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>setView(b.dataset.view));
// The floating control uses the existing persisted Furigana preference.
const furiganaButton=$('furigana');
let furiganaPeekTimer;
function syncFuriganaButton(){
  furiganaButton.setAttribute('aria-pressed',String(!!state.furigana));
  document.body.classList.toggle('no-ruby',!state.furigana);
}
syncFuriganaButton();
furiganaButton.onclick=(event)=>{
  state.furigana=!state.furigana;
  syncFuriganaButton();
  save();
  // A touch screen has no mouse hover. Briefly reveal the same checkbox after a tap.
  if(event?.pointerType==='touch'||(typeof window.matchMedia==='function'&&window.matchMedia('(hover: none)').matches&&event?.detail>0)){
    clearTimeout(furiganaPeekTimer);
    furiganaButton.classList.add('touch-peek');
    furiganaPeekTimer=setTimeout(()=>furiganaButton.classList.remove('touch-peek'),1400);
  }
};
function setLesson(l){if(rollStudyDay()||state.days[date].choicePending)return;if(!validLesson(l))throw Error('AI chưa trả bài học đầy đủ. Văn bản nguồn vẫn được giữ.');const previous=state.lesson, previousStep=state.lessonStep, previousReveal=state.revealed,previousAnswers=answers,previousFeedback=state.feedback; l.vocabId=nextVocabId();const previousRead=[state.readAt,state.readBy];state.lesson=l;state.lessonStep=state.step;state.revealed=false;answers={};state.feedback={};Resume.touch();running=false;try{renderStudy();}catch(e){state.lesson=previous;state.lessonStep=previousStep;state.revealed=previousReveal;answers=previousAnswers;state.feedback=previousFeedback;[state.readAt,state.readBy]=previousRead;running=false;save();renderStudy();throw Error('Không hiển thị được bài: '+e.message);}running=true;clockSample=null;save();timer();DriveSync.soon();$('lesson').scrollIntoView({behavior:'smooth',block:'start'})}
$('demo').onclick=()=>{let l=JSON.parse(JSON.stringify(DEMOS[mode()]));l.demo=true;setLesson(l)};
// Keep the unfinished source independently from daily progress. Never store the API key here.

let readingNewsSource=null, newsSelected=null;
const NEWS_PREF=SCOPE+'news-source', NEWS_LAST=SCOPE+'news-last';
function storedNewsSource(){try{const v=localStorage.getItem(NEWS_PREF);return News.SOURCES[v]?v:'fnn';}catch{return 'fnn';}}
function setNewsSource(v){const source=News.SOURCES[v];if(!source)return;$('newsSource').value=v;const home=$('newsHome');home.href=source.home;home.textContent=source.name+' ↗';$('newsUrl').placeholder=source.home+'articles/-/…';try{localStorage.setItem(NEWS_PREF,v);}catch{}}
function lastNews(source){try{return JSON.parse(localStorage.getItem(NEWS_LAST)||'{}')[source]||'';}catch{return '';}}
function rememberNews(source,url){try{const old=JSON.parse(localStorage.getItem(NEWS_LAST)||'{}');old[source]=url;localStorage.setItem(NEWS_LAST,JSON.stringify(old));}catch{}}
function provenance(value){const u=News.historyLink(value?.url);if(!u)return null;const source=News.sourceFor(u);return {kind:source?News.SOURCES[source].name:'NHK',url:u,title:String(value.title||''),method:['gemini','direct','worker'].includes(value.method)?value.method:'manual',...(value.method==='worker'&&Number.isInteger(value.pagesLoaded)?{pagesLoaded:value.pagesLoaded,pagesDetected:value.pagesDetected,paragraphs:value.paragraphs,checkedAt:value.checkedAt}:{})};}
setNewsSource(storedNewsSource());
function saveReadingDraft(text){if(!state.lesson){Resume.touch();save();}try{localStorage.setItem(DRAFT_KEY,JSON.stringify({text,topic:$('topic').value,source:readingNewsSource,at:Date.now()}));}catch(e){$('status').textContent='Không lưu được bản nháp: '+e.message}}
function restoreReadingDraft(){try{let d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(d&&typeof d.text==='string'&&!state.lesson&&mode()==='read'){$('sourceText').value=d.text;readingNewsSource=provenance(d.source);if(readingNewsSource){const source=News.sourceFor(readingNewsSource.url);if(source){setNewsSource(source);newsSelected=readingNewsSource;$('newsUrl').value=readingNewsSource.url;updateNewsLink();$('newsStatus').textContent='Đã khôi phục nguồn '+readingNewsSource.kind+'.'+(readingNewsSource.method==='gemini'?' Nội dung AI trích xuất, cần đối chiếu bài gốc.':'');}else{$('newsStatus').textContent='Đã giữ bản nháp và nguồn của bài cũ. Chọn FNN hoặc TBS để lấy tin mới.';}} $('topic').value=d.topic||'';$('generate').textContent='Tiếp tục phân tích';$('status').textContent='Đã khôi phục văn bản đang làm.'}}catch{}}

restoreReadingDraft();
if(recoveredBroken)$('status').textContent='Đã phục hồi giao diện từ bài học lỗi. Nếu ô văn bản trống, hãy dán lại bài gốc. Các nhóm phân tích mới được lưu trên trình duyệt này.';
$('sourceText').addEventListener('input',()=>{readingNewsSource=null;saveReadingDraft($('sourceText').value);});
$('topic').value=state.studyTopics[mode()]||$('topic').value;
$('topic').addEventListener('input',()=>{state.studyTopics[mode()]=$('topic').value;if(mode()==='read')saveReadingDraft($('sourceText').value);save();});

// News source provenance is attached only after a successful load.
function updateNewsLink(){const u=News.articleLink($('newsUrl').value),a=$('newsOpen');a.hidden=!u;if(u)a.href=u;else a.removeAttribute('href');}
$('newsSource').addEventListener('change',()=>{setNewsSource($('newsSource').value);newsSelected=null;$('newsUrl').value='';updateNewsLink();$('newsStatus').textContent='';});
$('newsUrl').addEventListener('input',()=>{newsSelected=null;const source=News.sourceFor(News.articleLink($('newsUrl').value));if(source)setNewsSource(source);updateNewsLink();});
function newsAllowed(){return mode()==='read'&&!state.lesson&&!state.days[date].choicePending&&!$('generate').disabled;}
async function newsJob(work){if(rollStudyDay()||!newsAllowed())return;const when=date,step=state.step,locked=['newsSource','newsRandom','newsLoad','newsUrl','generate','uploadReading','readingFile','sourceText','demo','topic'].map($),before=locked.map(x=>x.disabled);locked.forEach(x=>x.disabled=true);const current=()=>today()===when&&date===when&&state.step===step&&mode()==='read'&&!state.lesson&&!state.days[date].choicePending;try{await work(current);}catch(e){if(current())$('newsStatus').textContent=e.message+' Văn bản đang nhập được giữ nguyên.';}finally{locked.forEach((x,i)=>x.disabled=before[i]);}}
function commitNewsArticle(a,current){if(!current())return false;const name=News.SOURCES[a.source].name;if($('sourceText').value.trim()&&!confirm('Thay văn bản hiện tại bằng bài '+name+' đã tải?')){$('newsStatus').textContent='Đã giữ văn bản hiện tại.';return false;}$('sourceText').value=a.text;readingNewsSource={kind:name,url:a.url,title:a.title||'',method:a.method,pagesLoaded:a.pagesLoaded,pagesDetected:a.pagesDetected,paragraphs:a.paragraphs,checkedAt:a.checkedAt};newsSelected=readingNewsSource;$('newsUrl').value=a.url;updateNewsLink();$('generate').textContent='Tạo bài với AI';$('status').textContent='';saveReadingDraft(a.text);$('newsStatus').textContent='Cloudflare · HTML gốc, không qua AI viết lại · '+a.pagesLoaded+'/'+a.pagesDetected+' trang phát hiện được · '+a.paragraphs+' đoạn · '+a.text.length+' ký tự. Đã tải hết trang phát hiện được; hãy đối chiếu bài gốc vì không thể bảo đảm tuyệt đối đầy đủ.';return true;}
async function loadNewsArticle(u,current){const source=News.sourceFor(u),name=News.SOURCES[source].name;$('newsStatus').textContent='Đang thử tải bài '+name+'…';try{const a=await News.article(u,null,msg=>{if(current())$('newsStatus').textContent=msg;});commitNewsArticle(a,current);}catch(e){if(current())$('newsStatus').textContent=e.message+' Bấm Mở bài gốc, dán nội dung vào ô văn bản. Văn bản cũ được giữ nguyên.';}}
$('newsRandom').onclick=()=>newsJob(async current=>{const source=$('newsSource').value,name=News.SOURCES[source].name;$('newsStatus').textContent='Đang lấy danh sách tin '+name+'…';try{const result=await News.list(source,null,msg=>{if(current())$('newsStatus').textContent=msg;});if(!current())return;if(source==='fnn'){const a=await News.randomFnn(result.items,[lastNews(source),$('newsUrl').value,readingNewsSource?.url],msg=>{if(current())$('newsStatus').textContent=msg;},current);if(a&&commitNewsArticle(a,current))rememberNews(source,a.url);return;}const item=News.pick(result.items,lastNews(source)||News.articleLink($('newsUrl').value),Math.random,source);if(!item)throw Error('Danh sách trống.');newsSelected=item;rememberNews(source,item.url);$('newsUrl').value=item.url;updateNewsLink();$('newsStatus').textContent='Cloudflare · '+item.title;await loadNewsArticle(item.url,current);}catch(e){if(current())$('newsStatus').textContent=e.message+' Mở '+name+', chọn tin rồi dán link để thử Lấy nội dung. Văn bản cũ được giữ nguyên.';}});
$('newsLoad').onclick=()=>{const u=News.articleLink($('newsUrl').value);if(!u){$('newsStatus').textContent='Hãy dán link bài FNN hoặc TBS NEWS DIG hợp lệ (HTTPS).';return;}setNewsSource(News.sourceFor(u));rememberNews(News.sourceFor(u),u);newsJob(current=>loadNewsArticle(u,current));};
$('sourceText').addEventListener('paste',e=>{if(!News.articleLink($('newsUrl').value)||!e.clipboardData)return;const cleaned=News.cleanRubyClipboard(e.clipboardData.getData('text/html'));if(!cleaned)return;e.preventDefault();const t=$('sourceText');t.setRangeText(cleaned,t.selectionStart,t.selectionEnd,'end');t.dispatchEvent(new Event('input',{bubbles:true}));$('newsStatus').textContent='Đã bỏ ruby HTML khỏi phần vừa dán, giữ chữ gốc. Kiểm tra văn bản trước khi tạo bài.';});

// Reading-file input is separate from the grammar/vocabulary import.
$('uploadReading').onclick=()=>{
    if($('generate').disabled)return;
    $('readingFile').click();
};
$('readingFile').onchange=async()=>{
    const input=$('readingFile'), f=input.files?.[0], status=$('readingFileStatus');
    input.value='';
    if(!f||$('generate').disabled)return;
    if(!/\.(txt|doc|docx)$/i.test(f.name)){status.textContent='Chỉ hỗ trợ TXT, DOC, DOCX.';return;}
    if(/\.doc$/i.test(f.name)&&!docSupport){status.textContent='Bản GitHub không đọc DOC cũ. Hãy lưu lại thành DOCX rồi tải lên.';return;}
    if(!f.size||f.size>10*1024*1024){status.textContent='File rỗng hoặc lớn hơn 10 MB.';return;}
    if($('sourceText').value.trim()&&!confirm('Thay văn bản hiện tại bằng nội dung file đã chọn?'))return;
    const locked=[$('uploadReading'),input,$('generate'),$('sourceText'),$('demo')], before=locked.map(x=>x.disabled);
    locked.forEach(x=>x.disabled=true);
    status.textContent='Đang đọc file '+f.name+'…';
    try{
        const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Không đọc được file.'));reader.onabort=()=>reject(Error('Đã hủy đọc file.'));reader.readAsDataURL(f);});
        const r=await api('reading-file',{name:f.name,data});
        if(typeof r.text!=='string'||!r.text.trim())throw Error('Không tìm thấy nội dung văn bản.');
        if(mode()!=='read'||state.lesson)throw Error('Bài học đã thay đổi. Hãy chọn lại file khi mở bài đọc.');
        $('sourceText').value=r.text;readingNewsSource=null;
        $('generate').textContent='Tạo bài với AI';$('status').textContent='';
        saveReadingDraft($('sourceText').value);
        status.textContent=`Đã đọc ${r.name} · ${r.characters} ký tự${r.encoding?' · '+r.encoding:''}. Kiểm tra nội dung trước khi tạo bài.`+(r.characters>15000?' Văn bản vượt 15.000 ký tự; hãy chia thành các phần trong ô nhập trước khi tạo bài.':'');
    }catch(e){status.textContent=e.message+' Văn bản trước đó vẫn được giữ.';}
    finally{locked.forEach((x,i)=>x.disabled=before[i]);}
};

// Generation preview is independent of the active lesson and its study timer.
const GEN_READY_KEY=KEY+':generation-ready-v1';
let genPreview=null;
function generationIdentity(){return {date,step:state.step,mode:mode(),text:mode()==='read'?$('sourceText').value:'',topic:$('topic').value};}
function sameGeneration(job){const a=job?.identity,b=generationIdentity();return !!a&&!state.lesson&&!state.days[date]?.choicePending&&today()===date&&Object.keys(b).filter(k=>k!=='date').every(k=>a[k]===b[k]);}
function forgetReady(){try{localStorage.removeItem(GEN_READY_KEY);}catch{}}
function setGenerationText(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text;}
function clearPartialDisplay(){ $('partialPanel').hidden=true;$('partialDetails').replaceChildren();setGenerationText('partialCount',''); }
function setGenerationButton(id,enabled,label){const b=$(id);b.disabled=!enabled;b.classList.toggle('primary',enabled);b.classList.toggle('secondary',!enabled);setGenerationText(id,label);}
function resetGenerationPreview(){genPreview=null;forgetReady();clearPartialDisplay();syncGenerationPreview();}
function syncGenerationPreview(){
 const j=genPreview, valid=!!j&&sameGeneration(j);
 if(j&&!valid){if(j.seen.size||!$('partialPanel').hidden){j.seen.clear();clearPartialDisplay();}}
 const full=valid&&!!j.full;
 const unread=valid?j.items.filter(s=>!j.seen.has(s.id)).length:0;
 const seen=valid?j.seen.size:0;
 const partial=valid&&!full&&unread>0;
 setGenerationButton('showPartial',partial,seen?`Xem thêm ${full?0:unread} câu`:unread&&!full?`Xem ${unread} câu đã hoàn thành`:'Xem các câu đã hoàn thành');
 setGenerationButton('showFull',full,'Hiện toàn bộ');
 $('generationToolbar').classList.toggle('preview-active',valid&&(j.running||seen>0||full||unread>0));
 const done=valid?(full?j.full.sentences.length:j.items.length):0,total=valid?(full?j.full.sentences.length:j.total):0;
 if(mode()==='read')renderFocus(valid?(full?j.full.sentences:j.items):[],total,!!full);
 $('generationMeter').hidden=!valid||!total;
 if(total){$('generationMeter').max=total;$('generationMeter').value=done;}
 setGenerationText('generationProgress',!valid?'':full?`AI đã hoàn thành ${done}/${total} câu · Bấm Hiện toàn bộ.`:total?`${j.running?'AI đang tiếp tục':'Đã lưu tiến độ'} · ${done}/${total} câu · Đã xem ${seen} · Mới ${unread}`:'Đang chờ AI trả kết quả…');
 if(valid&&seen)setGenerationText('partialCount',`Đang xem ${seen}/${total} câu · ${full?'AI đã hoàn thành toàn bộ':unread?unread+' câu mới chưa xem':j.running?'Đang chờ thêm câu mới':'Đã lưu tiến độ'}.`);
 if(typeof Resume==='object')Resume.render();
}
function acceptGenerationSnapshot(j,s){if(!sameGeneration(j)||genPreview!==j||!s||!Number.isInteger(s.total)||!Array.isArray(s.items))return;const items=s.items.filter(x=>Number.isInteger(x?.id)&&x.id>=1&&x.id<=s.total&&validLesson({sentences:[x],exercises:[]}));if(new Set(items.map(x=>x.id)).size!==items.length||items.length!==s.done||items.length<j.items.length||j.items.some(x=>!items.some(y=>y.id===x.id)))return;items.forEach(x=>{ContextRuby.sync(x);GrammarGuard.sync(x);});const grew=items.length>j.items.length;j.items=items.sort((a,b)=>a.id-b.id);j.total=s.total;if(j.running){j.tick=Date.now();if(grew)DriveSync.soon(1000);}syncGenerationPreview();}
function persistGeneration(j){try{localStorage.setItem(GEN_READY_KEY,JSON.stringify({identity:j.identity,jobId:j.jobId,full:j.full}));return true;}catch{return false;}}
function startGenerationPreview(){Resume.touch();save();const identity=generationIdentity();if(genPreview&&sameGeneration(genPreview)){genPreview.running=true;genPreview.identity=identity;persistGeneration(genPreview);syncGenerationPreview();return genPreview;}resetGenerationPreview();genPreview={identity,jobId:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2),items:[],total:0,seen:new Set(),full:null,running:true};persistGeneration(genPreview);syncGenerationPreview();return genPreview;}
function stageGeneration(j,l){if(genPreview!==j||!sameGeneration(j))return false;ContextRuby.lesson(l);GrammarGuard.lesson(l);j.full=l;const saved=persistGeneration(j);syncGenerationPreview();return saved;}
function restoreGenerationReady(){try{const r=JSON.parse(localStorage.getItem(GEN_READY_KEY)||'null');if(r&&r.identity&&(/^[a-z0-9-]{12,80}$/).test(r.jobId||'')){const j=genPreview={identity:r.identity,jobId:r.jobId,full:validLesson(r.full)?r.full:null,items:[],seen:new Set(),total:r.full?.sentences?.length||0,running:false};syncGenerationPreview();if(!j.full&&sameGeneration(j)){api('lesson-preview',{mode:j.identity.mode,text:j.identity.text,topic:j.identity.topic,jobId:j.jobId}).then(c=>{if(!j.running&&genPreview===j){acceptGenerationSnapshot(j,c);showPartialRows(false);}}).catch(()=>{});$('generate').textContent='Tiếp tục phân tích';}}}catch{}}
$('showPartial').onclick=()=>showPartialRows(true);
function showPartialRows(scroll){const j=genPreview;if(!sameGeneration(j)||$('showPartial').disabled)return;
 const rows=j.items.filter(s=>!j.seen.has(s.id));if(!rows.length)return;
 const list=$('partialDetails'),first=j.seen.size===0;
 for(const s of rows){
   const next=Array.from(list.children).find(el=>Number(el.dataset.previewId)>s.id);
   const html=`<article class="detail" data-preview-id="${s.id}"><span class="eyebrow">CÂU ${s.id}${s.speaker?' · '+safe(s.speaker):''}</span><div class="jp" lang="ja">${ruby(s.ja)}</div><p class="translation"><strong>Dịch:</strong> ${safe(s.vi)}</p>${s.grammarOmitted?`<p class="muted">Đã ẩn ${safe(String(s.grammarOmitted))} mục ngữ pháp không đủ căn cứ.</p>`:''}${s.grammar.map(g=>`<div class="gram"><strong>${GrammarLink.name(g.pattern,g.source)}</strong>${g.evidence?`<p><b>Xuất hiện trong câu:</b> ${safe(g.evidence)}</p>`:'<p class="muted">Bài cũ · chưa có trích dẫn kiểm chứng.</p>'}<p><b>Cấu trúc:</b> ${safe(g.structure)}</p><p><b>Ý nghĩa:</b> ${GrammarLink.prose(g.meaning)}</p><p><b>Cách dùng:</b> ${GrammarLink.prose(g.usage)}</p><div class="jp">${ruby(g.example)}</div><p>${safe(g.exampleVi)}</p><div class="source">${safe(g.source||'Bổ sung')}</div></div>`).join('')}${j.identity.mode==='read'&&!s.grammar.length?'<p class="muted">Không nhận diện được mẫu ngữ pháp có căn cứ trong câu này; đối chiếu bản dịch.</p>':''}${(s.vocab||[]).length?`<p><b>Từ vựng:</b> ${s.vocab.map(v=>ruby(v.ja)+' — '+safe(v.vi)).join(' · ')}</p>`:''}</article>`;
   if(next)next.insertAdjacentHTML('beforebegin',html);else list.insertAdjacentHTML('beforeend',html);
   const card=list.querySelector(`[data-preview-id="${s.id}"]`);
   j.seen.add(s.id);
 }
 $('partialPanel').hidden=false;syncGenerationPreview();if(first&&scroll)$('partialPanel').scrollIntoView({behavior:'smooth',block:'start'});
}
$('showFull').onclick=async()=>{const j=genPreview;if(!sameGeneration(j)||!j.full||$('showFull').disabled)return;const l=j.full; $('showFull').disabled=true;try{setLesson(l);if(state.lesson!==l)return;resetGenerationPreview();$('status').textContent='';$('generate').textContent='Tạo bài với AI';if(!state.revealed)$('reveal').onclick();if(l.mode==='read'&&LocalEngine.missingReadingIds(l).length)await repairCurrentReading(l);}catch(e){$('status').textContent=e.message;syncGenerationPreview();}};
// A changed source/skill/day invalidates the preview, not the underlying reading checkpoint.
for(const id of ['sourceText','topic'])$(id).addEventListener('input',syncGenerationPreview);
// Nhận tiến độ phân tích từ thiết bị khác: đủ câu thì mở nguyên bài, chưa đủ thì hiện phần đã xong và cho phân tích tiếp.
async function resumeAnalysis(job){
 if(state.lesson||state.days[date]?.choicePending||mode()!==job.mode||job.mode!=='read'&&job.step!==state.step)return '';
 $('topic').value=job.topic;if(job.mode==='read')$('sourceText').value=job.text;else state.studyTopics[job.mode]=job.topic;
 const kept=genPreview&&sameGeneration(genPreview)&&(job.mode==='read'||genPreview.jobId===job.jobId)?genPreview:null;
 if(!kept){resetGenerationPreview();genPreview={identity:generationIdentity(),jobId:job.jobId,items:[],total:0,seen:new Set(),full:null,running:false};persistGeneration(genPreview);}
 const j=genPreview,request={mode:job.mode,text:job.mode==='read'?job.text:'',topic:job.topic,jobId:j.jobId};
 acceptGenerationSnapshot(j,await api('lesson-preview',request));if(genPreview!==j||!sameGeneration(j)||!j.total)return '';
 if(j.items.length===j.total){
  // Đã đủ câu: ghép thành bài ngay trên máy, không gọi AI.
  const l=await api('lesson',{...request,local:true,focus:[],cycle:state.step,config:{...config}});
  if(l?.pending!==true&&validLesson(l)&&genPreview===j&&sameGeneration(j)){if(job.mode==='read')l.source=readingNewsSource?{...readingNewsSource}:{kind:'Văn bản bạn cung cấp'};setLesson(l);if(state.lesson===l){pauseStudy();state.revealed=true;resetGenerationPreview();$('status').textContent='';$('generate').textContent='Tạo bài với AI';save();renderStudy();return 'full';}}
 }
 showPartialRows(false);$('generate').textContent='Tiếp tục phân tích';return kept?'partial':'new';
}
restoreGenerationReady();

$('generate').onclick=async()=>{if(rollStudyDay()||state.days[date].choicePending||$('generate').disabled)return;if(genPreview?.full&&sameGeneration(genPreview)){syncGenerationPreview();return;}let b=$('generate'),m=mode(),text=m==='read'?$('sourceText').value:'';if(!backendReady){$('status').textContent='Kho học trên trình duyệt chưa sẵn sàng. Hãy tải lại trang.';return;}if(m==='read'&&!text.trim()){$('status').textContent='Hãy dán bài văn hoặc tải file trước.';return}if(!hasAIConfig()){if(m==='read')saveReadingDraft(text);setView('settings');$('settingsStatus').textContent='Nhập API key và model trên trình duyệt này.';return}chooseFocus();b.disabled=true;let locked=[$('sourceText'),$('uploadReading'),$('readingFile'),$('demo'),$('topic'),$('newsSource'),$('newsRandom'),$('newsLoad'),$('newsUrl'),$('rerollFocus')];let prev=locked.map(x=>x.disabled);locked.forEach(x=>x.disabled=true);let step=state.step, requestDate=date, request={mode:m,text,topic:$('topic').value,focus:m==='read'?[]:[...focus],cycle:step,config:{...config}};if(m==='read')saveReadingDraft(text);$('status').textContent=m==='read'?'Đang kiểm tra phần đã lưu và phân tích câu còn thiếu…':'AI đang tạo bài và phân tích từng câu…';const j=startGenerationPreview();request.jobId=j.jobId;try{const cached=await api('lesson-preview',{mode:m,text,topic:request.topic,jobId:j.jobId});acceptGenerationSnapshot(j,cached);let l;while(true){if(today()!==requestDate||date!==requestDate||!sameGeneration(j))return;l=await api('lesson',request);if(!l||typeof l!=='object')throw Error('Phản hồi server không hợp lệ.');if(l.pending!==true){if(!validLesson(l))throw Error('AI trả bài học rỗng hoặc chưa đầy đủ.');break;}if(!Number.isInteger(l.done)||!Number.isInteger(l.total)||l.done<0||l.done>=l.total)throw Error('Phản hồi tiến độ không hợp lệ.');acceptGenerationSnapshot(j,l.preview);$('status').textContent=`Đã lưu ${l.done}/${l.total} câu · Tiếp theo: câu ${l.next} · Nhóm tối đa ${l.batchSize} câu.`;if(l.stopped){$('status').textContent+= ' '+(l.error||'Tạm dừng.')+' Bấm Tiếp tục phân tích khi sẵn sàng.';b.textContent='Tiếp tục phân tích';return}if(today()!==requestDate||date!==requestDate||state.step!==step||mode()!==m||state.days[date].choicePending){$('status').textContent='Đã lưu phần phân tích. Chu kỳ học đã thay đổi.';return}}if(today()!==requestDate||date!==requestDate||state.step!==step||mode()!==m||state.days[date].choicePending)return;if(m==='read')l.source=readingNewsSource?{...readingNewsSource}:{kind:'Văn bản bạn cung cấp'};const saved=stageGeneration(j,l);$('status').textContent='AI đã hoàn thành. Bấm Hiện toàn bộ.'+(saved?'':' Chưa lưu được bản chờ hiển thị; không đóng tab.');}catch(e){$('status').textContent=e.message+' · Các nhóm đã lưu được giữ lại. Bấm Tiếp tục phân tích.';b.textContent='Tiếp tục phân tích'}finally{j.running=false;b.disabled=false;locked.forEach((x,i)=>x.disabled=prev[i]);syncGenerationPreview();DriveSync.soon(1000);}};
function mic(i){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){$('feedback'+i).textContent='Trình duyệt không hỗ trợ micro. Hãy nhập câu trả lời bằng bàn phím.';return}try{if(recognition)recognition.abort();recognition=new R();recognition.lang='ja-JP';recognition.interimResults=false;recognition.onresult=e=>{$('answer'+i).value=e.results[0][0].transcript;answers[i]=$('answer'+i).value;delete state.feedback[i];save();$('feedback'+i).textContent='Đã nhận dạng văn bản. Bạn có thể chỉnh lại trước khi gửi.'};recognition.onerror=e=>$('feedback'+i).textContent='Lỗi nhận dạng: '+e.error;recognition.onend=()=>{recognition=null};recognition.start();$('feedback'+i).textContent='Đang nghe…'}catch(e){$('feedback'+i).textContent=e.message}}
const OJAD_URL='https://www.gavo.t.u-tokyo.ac.jp/ojad/phrasing/index';
function ojadPayload(s){return encodeURIComponent(plain(s||'').replace(/\s+/g,' ').trim())}
function ojadButtonHtml(s,label='⌒ OJAD'){let p=ojadPayload(s);return p&&jp(s)?`<button class="secondary mini ojadbtn" type="button" data-ojad="${p}">${safe(label)}</button>`:''}
async function openOjadText(encoded){let text='';try{text=decodeURIComponent(encoded||'')}catch{}text=text.trim();if(!text)return;let msg='';try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);msg='Đã copy câu tiếng Nhật. ';}}catch{msg='Không copy tự động được. ';}window.open(OJAD_URL,'_blank','noopener,noreferrer');if($('ojadStatus'))$('ojadStatus').textContent=msg+'Trang OJAD đã mở. Hãy dán câu vào ô nhập rồi bấm 「作成」 để xem pitch accent.'}
function bindOjadButtons(){document.querySelectorAll('[data-ojad]').forEach(b=>b.onclick=()=>openOjadText(b.dataset.ojad))}
// Patch only the ruby-bearing text nodes. Do not reset answers, feedback,
// vocabulary, elapsed time, or the current exercise while repairing a reading.
let rubyRepairJob=null;
function refreshReadingRubyTools(l,message=''){
 const reading=l?.mode==='read'&&!l.demo, missing=reading?LocalEngine.missingReadingIds(l):[],busy=rubyRepairJob===l;
 $('readingRubyTools').hidden=!reading||(!missing.length&&!busy&&!message);
 $('repairReadingRuby').hidden=!missing.length;$('repairReadingRuby').disabled=busy;
 $('readingRubyStatus').textContent=message||(missing.length?`Còn ${missing.length}/${l.sentences.length} câu thiếu Furigana: ${missing.join(', ')}.`:'');
}
async function repairCurrentReading(l=state.lesson){
 if(!l||l.mode!=='read'||l.demo||rubyRepairJob||reanalysisBusy)return;
 rubyRepairJob=l;let message='',skip=[];refreshReadingRubyTools(l,'Đang kiểm tra Furigana đã lưu…');
 try{
  while(state.lesson===l){
   const ai=skip.length>0||message==='local-done';
   if(ai&&!hasAIConfig()){message='Cần API key Gemini để bổ sung các cách đọc còn thiếu.';break;}
   const r=await api('reading-ruby',{lesson:l,ai,skip,config:{...config}});
   // Persist results to the same lesson object even if it is temporarily stored
   // in savedLessons; never assign them to a different active lesson.
   for(const row of r.updates||[]){const s=l.sentences[row.id-1];if(s&&plain(s.ja)===plain(row.ja))s.ja=row.ja;}
   // Original text can differ only in a legacy malformed annotation; use the
   // explicitly saved source as authority in that case.
   for(const row of r.updates||[]){const s=l.sentences[row.id-1];if(s&&typeof s.original==='string'&&plain(row.ja)===s.original)s.ja=row.ja;}
   if(typeof l.intro==='string')l.intro=l.intro.replace(/ Furigana có thể còn thiếu ở câu [\d, ]+\.$/,'');
   ContextRuby.lesson(l);save();if(state.lesson!==l)break;
   $('intro').textContent=l.intro||'';
   for(const row of r.updates||[]){const s=l.sentences[row.id-1];document.querySelectorAll(`[data-reading-ruby="${row.id-1}"]`).forEach(el=>el.innerHTML=ruby(s.ja));}
   document.querySelectorAll('[data-context-vocab]').forEach(el=>{const s=l.sentences[Number(el.dataset.contextVocab)];if(s)el.innerHTML='<b>Từ vựng:</b> '+(s.vocab||[]).map(v=>ruby(v.ja)+' — '+safe(v.vi)).join(' · ');});
   const remaining=LocalEngine.missingReadingIds(l);if(!remaining.length){message='Đã bổ sung Furigana cho toàn bộ các câu.';break;}
   if(r.error){message=`Còn ${remaining.length} câu thiếu Furigana. ${r.error} Bấm bổ sung lại khi sẵn sàng.`;break;}
   if(!ai){message='local-done';refreshReadingRubyTools(l,`Đang bổ sung Furigana riêng cho ${remaining.length} câu…`);continue;}
   skip.push(...(r.attempted||[]));
   if(!r.attempted?.length||remaining.every(id=>skip.includes(id))){message=`Còn ${remaining.length} câu chưa xác định đầy đủ cách đọc (${remaining.join(', ')}). Bấm bổ sung lại để thử tiếp.`;break;}
   refreshReadingRubyTools(l,`Đang bổ sung Furigana · còn ${remaining.length}/${l.sentences.length} câu…`);
  }
 }catch(e){message='Không bổ sung được Furigana: '+e.message+'. Phần đã lưu được giữ lại.';}
 finally{rubyRepairJob=null;if(state.lesson===l)refreshReadingRubyTools(l,message==='local-done'?'':message);else if(state.lesson)refreshReadingRubyTools(state.lesson);}
}
$('repairReadingRuby').onclick=()=>repairCurrentReading();

// Reanalysis is a new annotation job, not a new lesson or a source-cache hit.
// Keep the active lesson usable until every replacement sentence is verified.
const REANALYSIS_KEY=KEY+':reanalyze-v1';
let reanalysisBusy=false;
function reanalysisUnits(l){return l.sentences.map((s,i)=>({id:i+1,text:typeof s.original==='string'?s.original:plain(s.ja),speaker:s.speaker||''}));}
function reanalysisIdentity(l){return JSON.stringify([l.vocabId||'',l.mode||mode(),l.title||'',reanalysisUnits(l)]);}
function loadReanalysis(l){try{const j=JSON.parse(localStorage.getItem(REANALYSIS_KEY)||'null');if(j?.identity===reanalysisIdentity(l)&&Array.isArray(j.items)&&j.items.length<=l.sentences.length&&j.items.every((s,i)=>s.id===i+1&&plain(s.ja)===reanalysisUnits(l)[i].text&&validLesson({sentences:[s],exercises:[]})))return j;}catch{}return null;}
function saveReanalysis(j){try{localStorage.setItem(REANALYSIS_KEY,JSON.stringify(j));return true;}catch{return false;}}
function clearReanalysis(){try{localStorage.removeItem(REANALYSIS_KEY);}catch{}}
function syncReanalysis(){const b=$('reanalyzeLesson');if(!state.lesson)return;const j=loadReanalysis(state.lesson);b.disabled=reanalysisBusy;b.textContent=reanalysisBusy?'Đang phân tích lại…':j?'Tiếp tục phân tích lại bài':'Phân tích lại bài';$('newLesson').disabled=reanalysisBusy;if(!reanalysisBusy&&j)$('reanalyzeStatus').textContent=`Đã lưu ${j.items.length}/${state.lesson.sentences.length} câu · Bài cũ vẫn được giữ. Bấm Tiếp tục để xử lý phần còn lại.`;}
async function reanalyzeCurrentLesson(){
 if(reanalysisBusy||rollStudyDay()||!validLesson(state.lesson)||state.days[date].choicePending)return;
 const l=state.lesson, requestDate=date, step=state.step, units=reanalysisUnits(l), identity=reanalysisIdentity(l), status=$('reanalyzeStatus');
 if(!backendReady||!hasAIConfig()){status.textContent='Cần kết nối AI và kho học trước khi phân tích lại.';return;}
 if(rubyRepairJob){status.textContent='Đang bổ sung Furigana. Hãy thử lại khi hoàn thành.';return;}
 let j=loadReanalysis(l);if(!j){if(!confirm('Phân tích lại toàn bộ câu trong bài hiện tại bằng AI? Sẽ dùng thêm hạn mức API. Bài cũ, bài tập và thời gian học được giữ cho đến khi hoàn thành.'))return;j={identity,items:[]};}
 const stillActive=()=>state.lesson===l&&date===requestDate&&today()===requestDate&&state.step===step&&!state.days[date]?.choicePending;
 reanalysisBusy=true;syncReanalysis();let message='',size=4,committed=null;
 try{
  while(j.items.length<units.length){
   if(!stillActive())return;
   let group=[],n=0;for(const u of units.slice(j.items.length)){if(group.length&&(group.length>=size||n+u.text.length>750))break;group.push(u);n+=u.text.length;}
   const first=group[0].id,last=group.at(-1).id;
   status.textContent=`Đang phân tích lại ${j.items.length}/${units.length} câu · Bài cũ vẫn xem được.`;
   const result=await api('lesson-reanalyze',{mode:l.mode||mode(),units:group,context_before:units[first-2]?.text||'',context_after:units[last]?.text||'',focus:(l.mode||mode())==='read'?[]:[...focus],cycle:step,config:{...config}});
   if(!stillActive())return;
   const rows=Array.isArray(result?.items)?result.items:[];let accepted=0;
   for(const u of group){const matches=rows.filter(s=>s?.id===u.id);const s=matches[0];if(matches.length!==1||!validLesson({sentences:[s],exercises:[]})||plain(s.ja)!==u.text)break;ContextRuby.sync(s);GrammarGuard.sync(s,true,u.text);j.items.push(s);accepted++;}
   if(accepted&&!saveReanalysis(j))status.textContent='Không lưu được checkpoint. Giữ trang mở để tiếp tục.';
   if(accepted<group.length){if(group.length===1)throw Error(`AI chưa trả phân tích hợp lệ cho câu ${first}.`);size=Math.max(1,Math.floor(group.length/2));}else size=4;
  }
  if(!stillActive())return;
  const replacement={...l,vocabScanVersion:0,sentences:l.sentences.map((s,i)=>{const row=j.items[i];return {...s,ja:row.ja,vi:row.vi,grammar:row.grammar,vocab:row.vocab,grammarOmitted:row.grammarOmitted||0};})};
  if(!validLesson(replacement))throw Error('Kết quả phân tích lại chưa đầy đủ.');
  if(replacement.mode==='read')replacement.focusUsed=readUsedIds(replacement);
  // Preserve the original source, exercise answers, notebook identity and clock.
  state.lesson=replacement;
  try{renderLesson();save();renderLessonVocab();}catch(e){state.lesson=l;save();renderLesson();throw e;}
  committed=replacement;clearReanalysis();void ensureVocab(replacement,true);message=`Đã phân tích lại toàn bộ ${units.length} câu. Bài tập, nguồn bài và thời gian học được giữ nguyên.`;
 }catch(e){message=e.message+` · Đã xử lý ${j.items.length}/${units.length} câu. Bài cũ vẫn được giữ. Bấm Tiếp tục phân tích lại.`;if(stillActive())saveReanalysis(j);}
 finally{reanalysisBusy=false;syncReanalysis();if((state.lesson===l||state.lesson===committed)&&date===requestDate&&state.step===step)status.textContent=message||status.textContent;}
}
$('reanalyzeLesson').onclick=reanalyzeCurrentLesson;

function renderLesson(){const l=state.lesson;{const a=ContextRuby.lesson(l),b=GrammarGuard.lesson(l);if(a||b)save();}$('lessonGrammarPanel').hidden=l.mode!=='read';if(l.mode==='read'){renderReadingGrammar(l.sentences,l.sentences.length,true,true);}
refreshReadingRubyTools(l);$('reanalyzeStatus').textContent='';syncReanalysis();$('lessonTitle').textContent=l.title||names[state.step%3];$('intro').textContent=l.intro||'';$('sourceLink').replaceChildren();if(provenance(l.source)){const src=provenance(l.source),a=document.createElement('a');a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=src.kind+' · '+(src.title||'Mở bài gốc');$('sourceLink').append(a);if(l.source.method==='gemini')$('sourceLink').append(document.createTextNode(' · AI trích xuất – cần đối chiếu nguyên văn.'));}else if(l.source){$('sourceLink').textContent='Văn bản người dùng cung cấp';}else if(l.demo)$('sourceLink').textContent='Bài mẫu tự soạn · Không cần API';
const showOjad=l.mode==='speak'||l.mode==='translate';
if($('ojadStatus'))$('ojadStatus').textContent=showOjad?'Pitch accent chuẩn dùng OJAD. Bấm nút OJAD ở từng câu để copy câu và mở đúng trang OJAD.':'';
const sentenceRows=l.sentences.map((s,i)=>`<div class="sentence">${s.speaker?`<span class="speaker">${safe(s.speaker)}</span>`:''}<span class="jp" lang="ja" data-reading-ruby="${i}">${ruby(s.ja)}</span><div class="sentence-tools">${showOjad?ojadButtonHtml(s.ja,'⌒ OJAD'):''}</div></div>`).join('');
$('passage').innerHTML=l.mode==='translate'?'':`<div class="passage"><div class="row">${showOjad?ojadButtonHtml(l.sentences.map(s=>s.ja).join('\n'),'⌒ Mở OJAD cho toàn đoạn'):''}</div>${showOjad?'<p class="muted ojadnote">Bài nói hỗ trợ mở OJAD cho từng câu để kiểm tra pitch accent như trên trang gốc.</p>':''}${sentenceRows}</div>`;
$('exercises').innerHTML=(l.exercises||[]).map((e,i)=>`<div class="ex"><span class="eyebrow">${i+1} / ${{'vi-ja':'VIỆT → NHẬT','ja-vi':'NHẬT → VIỆT','roleplay':'NHẬP VAI','comprehension':'ĐỌC HIỂU'}[e.direction]||'BÀI TẬP'}</span><div class="${jp(e.prompt)?'jp':''}">${ruby(e.prompt)}</div><div class="row compact">${jp(e.prompt)?ojadButtonHtml(e.prompt,'⌒ Accent câu này'):''}</div><textarea id="answer${i}" rows="2" placeholder="Nhập câu trả lời của bạn…">${safe(answers[i]||'')}</textarea><div class="row"><button class="secondary" type="button" data-check="${i}">AI nhận xét</button>${e.direction==='roleplay'||e.direction==='vi-ja'?`<button class="secondary" type="button" data-mic="${i}">🎙 Nói tiếng Nhật</button>`:''}</div><p class="muted" id="feedback${i}"></p><div class="solution" ${state.revealed?'':'hidden'}><div class="row compact"><strong>Đáp án mẫu</strong>${jp(e.answer)?ojadButtonHtml(e.answer,'⌒ Accent đáp án'):''}</div><div>${ruby(e.answer)}</div><p>${GrammarLink.prose(FuriRules.correct(e.explanation),{furigana:true})}</p></div></div>`).join('');
(l.exercises||[]).forEach((e,i)=>{$('answer'+i).oninput=()=>{answers[i]=$('answer'+i).value;delete state.feedback[i];$('feedback'+i).textContent='';save();};$('feedback'+i).innerHTML=GrammarLink.prose(state.feedback[i]||'')});document.querySelectorAll('[data-mic]').forEach(b=>b.onclick=()=>mic(+b.dataset.mic));document.querySelectorAll('[data-check]').forEach(b=>b.onclick=async()=>{let i=+b.dataset.check,e=l.exercises[i],answer=$('answer'+i).value.trim();if(!answer){$('feedback'+i).textContent='Nhập câu trả lời trước.';return}if(!hasAIConfig()){$('feedback'+i).textContent='Cần cấu hình AI để nhận xét; bạn có thể xem đáp án mẫu.';return}b.disabled=true;$('feedback'+i).textContent='Đang nhận xét…';try{let r=await api('feedback',{question:e.prompt,answer,reference:e.answer,config});if(state.lesson===l&&$('answer'+i)?.value.trim()===answer){state.feedback[i]=(r.feedback||'')+'\n'+(r.corrected||'');$('feedback'+i).innerHTML=GrammarLink.prose(state.feedback[i]);save();}}catch(e){if(state.lesson===l&&$('feedback'+i))$('feedback'+i).textContent=e.message}finally{b.disabled=false}});
$('details').innerHTML=l.sentences.map((s,i)=>`<article class="detail"><span class="eyebrow">CÂU ${i+1}${s.speaker?' · '+safe(s.speaker):''}</span><div class="jp" data-reading-ruby="${i}">${ruby(s.ja)}</div><div class="row compact">${showOjad?ojadButtonHtml(s.ja,'⌒ OJAD câu này'):''}</div><p class="translation"><strong>Dịch:</strong> ${safe(s.vi)}</p>${s.grammarOmitted?`<p class="muted">Đã ẩn ${safe(String(s.grammarOmitted))} mục ngữ pháp không đủ căn cứ.</p>`:''}${(s.grammar||[]).map(g=>`<div class="gram"><strong>${GrammarLink.name(g.pattern,g.source)}</strong>${g.evidence?`<p><b>Xuất hiện trong câu:</b> ${safe(g.evidence)}</p>`:'<p class="muted">Bài cũ · chưa có trích dẫn kiểm chứng.</p>'}<p><b>Cấu trúc:</b> ${safe(g.structure)}</p><p><b>Ý nghĩa:</b> ${GrammarLink.prose(g.meaning)}</p><p><b>Cách dùng trong câu:</b> ${GrammarLink.prose(g.usage)}</p><div class="jp">${ruby(g.example)}</div><p>${safe(g.exampleVi)}</p><div class="source">${safe((()=>{let x=library.grammar.find(x=>x.id===g.source);return x?`${x.source} · trang ${x.page}`:g.source||'Bổ sung'})())}</div></div>`).join('')||(l.mode==='read'?'<p class="muted">Không nhận diện được mẫu ngữ pháp có căn cứ trong câu này; đối chiếu bản dịch.</p>':'<p class="muted">Không có mẫu trọng tâm được nhận diện; đối chiếu bản dịch.</p>')}${(s.vocab||[]).length?`<p data-context-vocab="${i}"><b>Từ vựng:</b> ${(s.vocab||[]).map(v=>ruby(v.ja)+' — '+safe(v.vi)).join(' · ')}</p>`:''}</article>`).join('');$('analysis').hidden=!state.revealed;$('reveal').textContent=state.revealed?'Ẩn phần giải thích':'Xem dịch & giải thích từng câu';bindOjadButtons();}
$('reveal').onclick=()=>{state.revealed=!state.revealed;save();$('analysis').hidden=!state.revealed;document.querySelectorAll('.solution').forEach(x=>x.hidden=!state.revealed);$('reveal').textContent=state.revealed?'Ẩn phần giải thích':'Xem dịch & giải thích từng câu';if(state.revealed)$('analysis').scrollIntoView({behavior:'smooth'})};$('pause').onclick=()=>{if(rollStudyDay())return;timer();running=!running;clockSample=null;timer()};$('newLesson').onclick=()=>{if(reanalysisBusy)return;if(rollStudyDay())return;timer();if(!confirm('Tạo bài khác cùng kỹ năng hôm nay? Thời gian đã học vẫn được giữ.'))return;running=false;clockSample=null;delete state.savedLessons[mode()];resetGenerationPreview();clearReanalysis();clearActive();Resume.touch();save();chooseFocus();renderStudy();DriveSync.soon();};
function renderLibrary(){$('libraryCount').textContent=`${library.grammar.length} mục ngữ pháp · ${library.vocabCount} mục từ đã học`;$('sources').textContent='Tài liệu: '+[...library.sources,...library.imports].map(x=>`${x.name} (${x.pages} trang/phần)`).join(' · ');let q=$('search').value.toLowerCase();$('grammarList').innerHTML=library.grammar.filter(x=>[x.pattern,x.meaning,x.source].join(' ').toLowerCase().includes(q)).map(x=>`<details class="libraryitem" data-grammar-id="${safe(x.id)}"><summary>${safe(x.pattern)} — ${safe(x.meaning)}</summary><div class="source">${safe(x.source)} · ${x.page?'trang '+x.page:'mục nhập thêm'} · Đã gặp trong ${state.focusCounts[x.id]||0} bài đủ 5 phút</div><div class="gv-body"></div></details>`).join('');fillLibrary();}
// Nội dung từng mẫu được dựng khi mở, phần còn lại dựng dần lúc máy rảnh để trang mở nhanh và Ctrl+F vẫn tìm được.
function fillGrammar(el){const body=el.querySelector('.gv-body');if(!body||body.firstChild)return;const g=library.grammar.find(x=>x.id===el.dataset.grammarId);if(g)body.innerHTML=GrammarView.render(g);}
let filling=0;
function fillLibrary(){const turn=++filling,rest=[...document.querySelectorAll('#grammarList .libraryitem')],idle=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),60));
 const step=t=>{if(turn!==filling||view!=='library')return;do{const el=rest.shift();if(!el)return;fillGrammar(el);}while(t.timeRemaining()>6);idle(step);};idle(step);}
$('grammarList').addEventListener('toggle',e=>{if(e.target.classList?.contains('libraryitem')&&e.target.open)fillGrammar(e.target);},true);
$('search').oninput=renderLibrary;$('importBtn').onclick=async()=>{let b=$('importBtn');let files=[...$('files').files];if(!files.length){$('importStatus').textContent='Chọn file trước.';return}b.disabled=true;let messages=[];for(let f of files){try{if(f.size>25000000)throw Error('File quá lớn');let data=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});let r=await api('import',{name:f.name,kind:$('importKind').value,data});messages.push('✓ '+r.name+' · '+r.count+' phần')}catch(e){messages.push('✗ '+f.name+' · '+e.message)}$('importStatus').textContent=messages.join(' | ')}b.disabled=false;await loadLibrary();if(state.lesson)await ensureVocab(state.lesson,true)};
$('addGrammar').onclick=async()=>{try{await api('grammar',{pattern:$('newPattern').value,meaning:$('newMeaning').value,context:$('newContext').value});['newPattern','newMeaning','newContext'].forEach(x=>$(x).value='');$('importStatus').textContent='Đã thêm mẫu.';await loadLibrary()}catch(e){$('importStatus').textContent=e.message}};
function renderHistory(){let days=Object.entries(state.days).sort((a,b)=>b[0].localeCompare(a[0]));let complete=days.filter(([d,x])=>x.seconds>=300);let streak=0,d=parseDate(date);if(!state.days[date]?.complete)d.setDate(d.getDate()-1);while(state.days[today(d)]?.complete){streak++;d.setDate(d.getDate()-1)}$('metrics').innerHTML=[['Ngày hoàn thành',complete.length],['Chuỗi ngày liên tiếp',streak],['Phút đã học',Math.floor(days.reduce((s,[d,x])=>s+x.seconds,0)/60)]].map(([n,v])=>`<div class="metric"><span class="muted">${n}</span><strong>${v}</strong></div>`).join('');let now=parseDate(date),first=new Date(now.getFullYear(),now.getMonth(),1),n=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();$('calendar').innerHTML=['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<span class="muted day">${x}</span>`).join('')+'<span></span>'.repeat((first.getDay()+6)%7)+Array.from({length:n},(_,i)=>{let k=today(new Date(now.getFullYear(),now.getMonth(),i+1));return `<span class="day ${state.days[k]?.complete?'done':''} ${k===date?'today':''}">${i+1}</span>`}).join('');$('historyList').innerHTML=days.map(([d,x])=>`<div class="historyrow"><span>${safe(d)} · ${names[x.step%3]}</span><span>${fmt(x.seconds)} · ${x.complete?'✓ Đã học':'Chưa đủ'}</span></div>`).join('')}
$('exportProgress').onclick=()=>{let url=URL.createObjectURL(new Blob([JSON.stringify({...state,grammarDrill:GrammarDrill.backup()},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='nihongo-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('restore').onchange=async()=>{try{let x=JSON.parse(await $('restore').files[0].text());if(!x.days||typeof x.days!=='object'||!Number.isInteger(x.step))throw Error('File không hợp lệ');if(!confirm('Thay thế tiến độ hiện tại?'))return;const {grammarDrill,...progress}=x;if(grammarDrill)GrammarDrill.restore(grammarDrill);takeOtherTab();state=upgradeState(progress);answers=state.answers;running=false;clockSample=null;initDay();save();location.reload()}catch(e){alert(e.message)}};
function hasAIConfig(){return !!(LocalEngine.MODEL_LIST.includes(config.model)&&config.key&&config.provider==='gemini');}
function showFallback(){ $('fallbackBox').hidden=$('provider').value!=='gemini'; }
function showConfig(){ $('provider').value=config.provider;$('model').value=config.model;$('key').value=config.key;$('autoFallback').checked=config.autoFallback;showFallback(); }
$('provider').onchange=showFallback;
showConfig();
$('saveSettings').onclick=()=>{const next={provider:$('provider').value,model:$('model').value.trim(),key:$('key').value.trim(),autoFallback:$('autoFallback').checked};if(!LocalEngine.MODEL_LIST.includes(next.model)||!next.key||next.provider!=='gemini'){$('settingsStatus').textContent='Nhập model và API key hợp lệ.';return;}try{localStorage.setItem(CONFIG_KEY,JSON.stringify(next));config=next;$('aiRuntime').hidden=true;sessionStorage.removeItem('nihongo-config');$('settingsStatus').textContent='Đã lưu riêng trên trình duyệt này, kể cả khi đóng tab; không đồng bộ sang thiết bị khác. Tạo bài để kiểm tra kết nối.';}catch(e){$('settingsStatus').textContent='Không lưu được cấu hình: '+e.message;}};
$('clearSettings').onclick=()=>{try{localStorage.removeItem(CONFIG_KEY);sessionStorage.removeItem('nihongo-config');config=emptyConfig();$('aiRuntime').hidden=true;showConfig();$('settingsStatus').textContent='Đã xóa cấu hình AI trên trình duyệt này.';}catch(e){$('settingsStatus').textContent='Không xóa được cấu hình: '+e.message;}};
window.addEventListener('storage',e=>{if(e.key===LocalEngine.LIB_REV){LocalEngine.forgetLib();loadLibrary();return;}if(e.key===CONFIG_KEY||e.key===null){try{config=parseConfig(localStorage.getItem(CONFIG_KEY));showConfig();$('settingsStatus').textContent='Cấu hình AI đã được cập nhật từ tab khác.';}catch(e){console.warn(e);}}});
// Vocabulary module is loaded before startup; existing v0.1 progress key is preserved.


window.addEventListener('pagehide',()=>{takeClockSample(true);clockSample=null;save();});
