'use strict';
const $=id=>document.getElementById(id), modes=['read','speak','translate'], names=['Luyện đọc','Luyện nói','Luyện dịch'], descs=['Đọc văn bản tiếng Nhật, tự hiểu nội dung rồi kiểm tra bản dịch.','Đọc thành tiếng và nhập vai trong hội thoại tiếng Nhật.','Dịch Việt → Nhật và Nhật → Việt, đối chiếu lời giải.'];
const SCOPE='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':';
const KEY=SCOPE+'progress', APP_VERSION='1.0', DRAFT_KEY=SCOPE+'draft';
let backendReady=false, isCloud=false, docSupport=false;
function validLesson(l){return !!l && l.pending!==true && Array.isArray(l.sentences) && l.sentences.length>0 && l.sentences.every(x=>x && typeof x.ja==='string' && x.ja.trim() && typeof x.vi==='string' && Array.isArray(x.grammar)) && Array.isArray(l.exercises);}
function today(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function parseDate(s){let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
function readLocal(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}
let state=Object.assign({days:{},step:0,lesson:null,lessonStep:-1,focusCounts:{},furigana:true,newVocab:{},ignoredVocab:{},vocabLessonSeq:0},readLocal());
const CONFIG_KEY=SCOPE+'config';
const emptyConfig=()=>({provider:'gemini',model:'gemini-3.8-flash',key:'',autoFallback:true});
function parseConfig(raw){const c=JSON.parse(raw||'{}');return {provider:'gemini',model:LocalEngine.MODEL_LIST.includes(c?.model)?c.model:LocalEngine.MODEL_LIST[0],key:typeof c?.key==='string'?c.key:'',autoFallback:c?.autoFallback!==false};}
function loadConfig(){try{return parseConfig(localStorage.getItem(CONFIG_KEY));}catch{return emptyConfig();}}
let config=loadConfig();
let library={grammar:[],sources:[],imports:[],vocabCount:0}, focus=[],running=false, view='study', date=today(), last=performance.now(), activeTab=true, answers={}, recognition=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){$('status').textContent='Không lưu được tiến độ: '+e.message}}
// A completed day unlocks exactly one next step. A choice never changes that day's skill.
function nextDayRecord(previous){
    if(!previous)return {step:0,seconds:0,complete:false};
    const eligible=previous.seconds>=300||previous.choicePending===true;
    const choice=previous.seconds>=300?previous.nextChoice:null;
    return {step:previous.step+(eligible&&choice==='advance'?1:0),seconds:0,complete:false,
        choicePending:eligible&&choice!=='stay'&&choice!=='advance'};
}
function applyDayChoice(day,choice){
    if(choice!=='stay'&&choice!=='advance')return false;
    if(day.choicePending===true&&day.seconds===0){
        if(choice==='advance')day.step++;
        day.choicePending=false;
        return true;
    }
    if(day.seconds>=300){day.nextChoice=choice;return true;}
    return false;
}
function syncDayStep(){
    state.step=state.days[date].step;
    if(state.lessonStep!==state.step){state.lesson=null;state.lessonStep=-1;state.revealed=false;answers={};}
}
function initDay(){
    const t=today();
    if(!state.days[t]){
        const prev=Object.keys(state.days).filter(x=>x<t).sort().pop();
        state.days[t]=nextDayRecord(prev?state.days[prev]:null);
    }
    date=t;syncDayStep();save();
}
initDay(); const mode=()=>modes[state.step%3];
let recoveredBroken=false;
if(state.lesson&&!validLesson(state.lesson)){const broken=state.lesson;try{if(broken.sourceText&&!localStorage.getItem(DRAFT_KEY))localStorage.setItem(DRAFT_KEY,JSON.stringify({text:broken.sourceText}));localStorage.setItem('nihongo-recovery-v06',JSON.stringify(broken));}catch{}state.lesson=null;state.lessonStep=-1;state.revealed=false;recoveredBroken=true;save();}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function ruby(s){return safe(s).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>')}
function plain(s){return String(s??'').replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'$1')}
function jp(s){return /[\u3040-\u30ff\u3400-\u9fff]/.test(s||'')}
function fmt(n){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function showAITrace(a){if(!a)return;const events=(a.events||[]).map(e=>`${e.model} · ${e.code}${e.skipped?' (đang chờ)':''}`);$('aiRuntime').hidden=false;$('aiRuntime').textContent=(a.model?`AI: ${a.model}${a.model!==a.primary?' (dự phòng)':''}`:'AI: yêu cầu chưa thành công')+(events.length?' | '+events.join(' → '):'');}
async function api(path,data){try{let j=await LocalEngine.api(path,data);showAITrace(j._ai);delete j._ai;return j;}catch(e){showAITrace(e.aiTrace);throw e;}}
function chooseFocus(shuffle=false){let rows=[...library.grammar];if(shuffle)rows.sort(()=>Math.random()-.5);else rows.sort((a,b)=>(state.focusCounts[a.id]||0)-(state.focusCounts[b.id]||0));focus=rows.slice(0,5).map(x=>x.id);renderFocus()}
function renderFocus(){$('focus').innerHTML=focus.map(id=>{let x=library.grammar.find(r=>r.id===id);return x?`<span class="chip" title="${safe(x.meaning)}">${safe(x.pattern)}</span>`:''}).join('')||'<span class="muted">Chưa có danh mục. Vào Kho ngữ pháp để nhập file kho học cá nhân JSON.</span>'}
async function loadLibrary(){try{library=await api('library');chooseFocus();renderLibrary();backendReady=true;isCloud=true;docSupport=false;$('cloudNotice').hidden=false;$('readingFile').accept='.txt,.docx';$('readingFileStatus').textContent='TXT, DOCX · tối đa 10 MB. DOC: lưu thành DOCX trước.';if(view==='vocabulary')renderNotebook();}catch(e){backendReady=false;$('status').textContent='Không mở được kho học: '+e.message;}}
$('importPack').onchange=async()=>{const f=$('importPack').files?.[0];$('importPack').value='';if(!f)return;try{if(f.size>25*1024*1024)throw Error('File kho học quá lớn.');const r=await LocalEngine.importPack(JSON.parse(await f.text()));await loadLibrary();$('importStatus').textContent=`Đã nhập ${r.grammar} mục ngữ pháp và ${r.vocab} mục từ vựng trên trình duyệt này.`;if(state.lesson)await ensureVocab(state.lesson,true);}catch(e){$('importStatus').textContent=e.message;}};
$('exportPack').onclick=async()=>{try{const l=await LocalEngine.loadLib();const u=URL.createObjectURL(new Blob([JSON.stringify(l)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='nihongo-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){$('importStatus').textContent=e.message;}};
function renderSkillChoice(){
    const d=state.days[date], pending=d.choicePending===true, eligible=d.seconds>=300;
    $('skillChoice').hidden=!(pending||eligible);
    const current=names[d.step%3], next=names[(d.step+1)%3];
    $('skillChoiceTitle').textContent=pending?'Chọn kỹ năng hôm nay':'Chọn kỹ năng ngày mai';
    $('staySkill').textContent='Tiếp tục '+current.toLowerCase();
    $('advanceSkill').textContent='Chuyển sang '+next.toLowerCase();
    for(const [id,choice] of [['staySkill','stay'],['advanceSkill','advance']]){
        const b=$(id), selected=!pending&&d.nextChoice===choice;
        b.classList.toggle('primary',selected);b.classList.toggle('secondary',!selected);
        b.setAttribute('aria-pressed',String(selected));
    }
    $('skillChoiceNote').textContent=pending?'Bạn đã đủ điều kiện ở ngày học trước. Chọn một kỹ năng để bắt đầu hôm nay.'
        :d.nextChoice==='stay'||d.nextChoice==='advance'?'Đã lưu: ngày học tiếp theo '+(d.nextChoice==='stay'?current.toLowerCase():next.toLowerCase())+'. Có thể đổi lựa chọn trước ngày mới.'
        :'Đã đủ 5 phút. Chọn trước cho ngày mai hoặc quyết định khi mở ứng dụng vào ngày học tiếp theo.';
}
function chooseSkill(choice){
    if(today()!==date)return; // The timer will initialize the new day before a selection is accepted.
    const d=state.days[date], pending=d.choicePending===true;
    if(!applyDayChoice(d,choice))return;
    if(pending){running=false;syncDayStep();save();chooseFocus();renderStudy();restoreReadingDraft();}
    else{save();timer();}
}
$('staySkill').onclick=()=>chooseSkill('stay');
$('advanceSkill').onclick=()=>chooseSkill('advance');
function timer(){const d=state.days[date];$('clock').textContent=fmt(d.seconds)+' / 05:00';$('bar').style.width=Math.min(d.seconds/300*100,100)+'%';$('timerStatus').textContent=d.choicePending?'Chọn kỹ năng để bắt đầu':d.complete?'✓ Đã điểm danh · '+(d.nextChoice==='stay'?'Ngày mai tiếp tục '+names[state.step%3].toLowerCase():d.nextChoice==='advance'?'Ngày mai sang '+names[(state.step+1)%3].toLowerCase():'Chọn kỹ năng ngày mai'):running&&view==='study'&&!document.hidden&&document.hasFocus()?'Đang tính giờ học':'Tạm dừng / chưa bắt đầu';$('pause').textContent=running?'Tạm dừng':'Tiếp tục học';renderSkillChoice();}
setInterval(()=>{let now=performance.now(),dt=now-last;last=now;if(today()!==date){running=false;initDay();chooseFocus();renderStudy();restoreReadingDraft();if(view==='history')renderHistory();return}if(!state.days[date].choicePending&&running&&view==='study'&&state.lesson&&state.lessonStep===state.step&&!document.hidden&&document.hasFocus()&&dt<2200){let d=state.days[date];d.seconds++;if(d.seconds>=300&&!d.complete){d.complete=true;for(const id of state.lesson.focusUsed||[])state.focusCounts[id]=(state.focusCounts[id]||0)+1;}save()}timer()},1000);
function renderStudy(){let i=state.step%3;$('dateLabel').textContent=date+'  ·  VÒNG '+(Math.floor(state.step/3)+1);$('modeTitle').textContent=names[i];$('modeDesc').textContent=descs[i];$('cycle').innerHTML=names.map((n,j)=>`<div class="step ${i===j?'current':''}"><span>0${j+1} · ${i===j?(state.days[date].choicePending?'CHỜ CHỌN':'HÔM NAY'):'CHU KỲ'}</span><strong>${n}</strong></div>`).join('');$('readControls').hidden=i!==0;const pending=state.days[date].choicePending===true;$('controls').hidden=pending||!!state.lesson;$('lesson').hidden=pending||!state.lesson;if(state.lesson&&!pending){try{if(!validLesson(state.lesson))throw Error('Bài học đã lưu không hợp lệ');renderLesson();}catch(e){running=false;$('controls').hidden=false;$('lesson').hidden=true;$('status').textContent='Không hiển thị được bài đã lưu: '+e.message;throw e;}ensureVocab(state.lesson)}timer()}
function setView(v){view=v;document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==v);document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===v));$('pageTitle').textContent={study:'Bài học hôm nay',library:'Kho ngữ pháp',history:'Điểm danh',vocabulary:'Sổ từ mới',settings:'Cài đặt AI'}[v];if(v==='history')renderHistory();if(v==='library')renderLibrary();if(v==='vocabulary')renderNotebook();timer()}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('furigana').checked=state.furigana;document.body.classList.toggle('no-ruby',!state.furigana);$('furigana').onchange=()=>{state.furigana=$('furigana').checked;document.body.classList.toggle('no-ruby',!state.furigana);save()};
$('reroll').onclick=()=>chooseFocus(true);
function setLesson(l){if(state.days[date].choicePending)return;if(!validLesson(l))throw Error('AI chưa trả bài học đầy đủ. Văn bản nguồn vẫn được giữ.');const previous=state.lesson, previousStep=state.lessonStep, previousReveal=state.revealed; l.vocabId=nextVocabId();state.lesson=l;state.lessonStep=state.step;state.revealed=false;answers={};running=false;try{renderStudy();}catch(e){state.lesson=previous;state.lessonStep=previousStep;state.revealed=previousReveal;running=false;save();renderStudy();throw Error('Không hiển thị được bài: '+e.message);}running=true;save();timer();$('lesson').scrollIntoView({behavior:'smooth',block:'start'})}
$('demo').onclick=()=>{let l=JSON.parse(JSON.stringify(DEMOS[mode()]));l.demo=true;setLesson(l)};
// Keep the unfinished source independently from daily progress. Never store the API key here.

function saveReadingDraft(text){try{localStorage.setItem(DRAFT_KEY,JSON.stringify({text,topic:$('topic').value}));}catch(e){$('status').textContent='Không lưu được bản nháp: '+e.message}}
function restoreReadingDraft(){try{let d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(d&&typeof d.text==='string'&&!state.lesson&&mode()==='read'){$('sourceText').value=d.text;$('topic').value=d.topic||'';$('generate').textContent='Tiếp tục phân tích';$('status').textContent='Đã khôi phục văn bản đang làm.'}}catch{}}
restoreReadingDraft();
if(recoveredBroken)$('status').textContent='Đã phục hồi giao diện từ bài học lỗi. Nếu ô văn bản trống, hãy dán lại bài gốc. Các nhóm phân tích mới được lưu trên trình duyệt này.';
$('sourceText').addEventListener('input',()=>saveReadingDraft($('sourceText').value));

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
        $('sourceText').value=r.text;
        $('generate').textContent='Tạo bài với AI';$('status').textContent='';
        saveReadingDraft($('sourceText').value);
        status.textContent=`Đã đọc ${r.name} · ${r.characters} ký tự${r.encoding?' · '+r.encoding:''}. Kiểm tra nội dung trước khi tạo bài.`+(r.characters>15000?' Văn bản vượt 15.000 ký tự; hãy chia thành các phần trong ô nhập trước khi tạo bài.':'');
    }catch(e){status.textContent=e.message+' Văn bản trước đó vẫn được giữ.';}
    finally{locked.forEach((x,i)=>x.disabled=before[i]);}
};

$('generate').onclick=async()=>{if(state.days[date].choicePending)return;let b=$('generate'),m=mode(),text=m==='read'?$('sourceText').value:'';if(!backendReady){$('status').textContent='Kho học trên trình duyệt chưa sẵn sàng. Hãy tải lại trang.';return;}if(m==='read'&&!text.trim()){$('status').textContent='Hãy dán bài văn hoặc tải file trước.';return}if(!hasAIConfig()){if(m==='read')saveReadingDraft(text);setView('settings');$('settingsStatus').textContent='Nhập API key và model trên trình duyệt này.';return}b.disabled=true;let locked=[$('sourceText'),$('uploadReading'),$('readingFile'),$('demo'),$('reroll'),$('topic')];let prev=locked.map(x=>x.disabled);locked.forEach(x=>x.disabled=true);let step=state.step, requestDate=date, request={mode:m,text,topic:$('topic').value,focus:[...focus],cycle:step,config:{...config}};if(m==='read')saveReadingDraft(text);$('status').textContent=m==='read'?'Đang kiểm tra phần đã lưu và phân tích câu còn thiếu…':'AI đang tạo bài và phân tích từng câu…';try{let l;while(true){l=await api('lesson',request);if(!l||typeof l!=='object')throw Error('Phản hồi server không hợp lệ.');if(l.pending!==true){if(!validLesson(l))throw Error('AI trả bài học rỗng hoặc chưa đầy đủ.');break;}if(!Number.isInteger(l.done)||!Number.isInteger(l.total)||l.done<0||l.done>=l.total)throw Error('Phản hồi tiến độ không hợp lệ.');$('status').textContent=`Đã lưu ${l.done}/${l.total} câu · Tiếp theo: câu ${l.next} · Nhóm tối đa ${l.batchSize} câu.`;if(l.stopped){$('status').textContent+= ' '+(l.error||'Tạm dừng.')+' Bấm Tiếp tục phân tích khi sẵn sàng.';b.textContent='Tiếp tục phân tích';return}if(date!==requestDate||state.step!==step||mode()!==m||state.days[date].choicePending){$('status').textContent='Đã lưu phần phân tích. Chu kỳ học đã thay đổi.';return}}if(date!==requestDate||state.step!==step||mode()!==m||state.days[date].choicePending)return;if(m==='read')l.source={kind:'Văn bản bạn cung cấp'};setLesson(l);if(m==='read'){b.textContent='Tạo bài với AI'}$('status').textContent=''}catch(e){$('status').textContent=e.message+(m==='read'?' · Các nhóm đã lưu được giữ lại. Bấm Tiếp tục phân tích.':'');if(m==='read')b.textContent='Tiếp tục phân tích'}finally{b.disabled=false;locked.forEach((x,i)=>x.disabled=prev[i])}};
function mic(i){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){$('feedback'+i).textContent='Trình duyệt không hỗ trợ micro. Hãy nhập câu trả lời bằng bàn phím.';return}try{if(recognition)recognition.abort();recognition=new R();recognition.lang='ja-JP';recognition.interimResults=false;recognition.onresult=e=>{$('answer'+i).value=e.results[0][0].transcript;answers[i]=$('answer'+i).value;$('feedback'+i).textContent='Đã nhận dạng văn bản. Bạn có thể chỉnh lại trước khi gửi.'};recognition.onerror=e=>$('feedback'+i).textContent='Lỗi nhận dạng: '+e.error;recognition.onend=()=>{recognition=null};recognition.start();$('feedback'+i).textContent='Đang nghe…'}catch(e){$('feedback'+i).textContent=e.message}}
const OJAD_URL='https://www.gavo.t.u-tokyo.ac.jp/ojad/phrasing/index';
function ojadPayload(s){return encodeURIComponent(plain(s||'').replace(/\s+/g,' ').trim())}
function ojadButtonHtml(s,label='⌒ OJAD'){let p=ojadPayload(s);return p&&jp(s)?`<button class="secondary mini ojadbtn" type="button" data-ojad="${p}">${safe(label)}</button>`:''}
async function openOjadText(encoded){let text='';try{text=decodeURIComponent(encoded||'')}catch{}text=text.trim();if(!text)return;let msg='';try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);msg='Đã copy câu tiếng Nhật. ';}}catch{msg='Không copy tự động được. ';}window.open(OJAD_URL,'_blank','noopener,noreferrer');if($('ojadStatus'))$('ojadStatus').textContent=msg+'Trang OJAD đã mở. Hãy dán câu vào ô nhập rồi bấm 「作成」 để xem pitch accent.'}
function bindOjadButtons(){document.querySelectorAll('[data-ojad]').forEach(b=>b.onclick=()=>openOjadText(b.dataset.ojad))}
function renderLesson(){const l=state.lesson;$('lessonTitle').textContent=l.title||names[state.step%3];$('intro').textContent=l.intro||'';$('sourceLink').replaceChildren();if(l.source){$('sourceLink').textContent='Văn bản người dùng cung cấp';}else if(l.demo)$('sourceLink').textContent='Bài mẫu tự soạn · Không cần API';
const showOjad=l.mode==='speak'||l.mode==='translate';
if($('ojadStatus'))$('ojadStatus').textContent=showOjad?'Pitch accent chuẩn dùng OJAD. Bấm nút OJAD ở từng câu để copy câu và mở đúng trang OJAD.':'';
const sentenceRows=l.sentences.map((s,i)=>`<div class="sentence">${s.speaker?`<span class="speaker">${safe(s.speaker)}</span>`:''}<span class="jp" lang="ja">${ruby(s.ja)}</span><div class="sentence-tools">${showOjad?ojadButtonHtml(s.ja,'⌒ OJAD'):''}</div></div>`).join('');
$('passage').innerHTML=l.mode==='translate'?'':`<div class="passage"><div class="row">${showOjad?ojadButtonHtml(l.sentences.map(s=>s.ja).join('\n'),'⌒ Mở OJAD cho toàn đoạn'):''}</div>${showOjad?'<p class="muted ojadnote">Bài nói hỗ trợ mở OJAD cho từng câu để kiểm tra pitch accent như trên trang gốc.</p>':''}${sentenceRows}</div>`;
$('exercises').innerHTML=(l.exercises||[]).map((e,i)=>`<div class="ex"><span class="eyebrow">${i+1} / ${{'vi-ja':'VIỆT → NHẬT','ja-vi':'NHẬT → VIỆT','roleplay':'NHẬP VAI','comprehension':'ĐỌC HIỂU'}[e.direction]||'BÀI TẬP'}</span><div class="${jp(e.prompt)?'jp':''}">${ruby(e.prompt)}</div><div class="row compact">${jp(e.prompt)?ojadButtonHtml(e.prompt,'⌒ Accent câu này'):''}</div><textarea id="answer${i}" rows="2" placeholder="Nhập câu trả lời của bạn…">${safe(answers[i]||'')}</textarea><div class="row"><button class="secondary" type="button" data-check="${i}">AI nhận xét</button>${e.direction==='roleplay'||e.direction==='vi-ja'?`<button class="secondary" type="button" data-mic="${i}">🎙 Nói tiếng Nhật</button>`:''}</div><p class="muted" id="feedback${i}"></p><div class="solution" ${state.revealed?'':'hidden'}><div class="row compact"><strong>Đáp án mẫu</strong>${jp(e.answer)?ojadButtonHtml(e.answer,'⌒ Accent đáp án'):''}</div><div>${ruby(e.answer)}</div><p>${ruby(e.explanation)}</p></div></div>`).join('');
(l.exercises||[]).forEach((e,i)=>{$('answer'+i).oninput=()=>answers[i]=$('answer'+i).value});document.querySelectorAll('[data-mic]').forEach(b=>b.onclick=()=>mic(+b.dataset.mic));document.querySelectorAll('[data-check]').forEach(b=>b.onclick=async()=>{let i=+b.dataset.check,e=l.exercises[i],answer=$('answer'+i).value.trim();if(!answer){$('feedback'+i).textContent='Nhập câu trả lời trước.';return}if(!hasAIConfig()){$('feedback'+i).textContent='Cần cấu hình AI để nhận xét; bạn có thể xem đáp án mẫu.';return}b.disabled=true;$('feedback'+i).textContent='Đang nhận xét…';try{let r=await api('feedback',{question:e.prompt,answer,reference:e.answer,config});$('feedback'+i).textContent=(r.feedback||'')+'\n'+(r.corrected||'')}catch(e){$('feedback'+i).textContent=e.message}finally{b.disabled=false}});
$('details').innerHTML=l.sentences.map((s,i)=>`<article class="detail"><span class="eyebrow">CÂU ${i+1}${s.speaker?' · '+safe(s.speaker):''}</span><div class="jp">${ruby(s.ja)}</div><div class="row compact">${showOjad?ojadButtonHtml(s.ja,'⌒ OJAD câu này'):''}</div><p class="translation"><strong>Dịch:</strong> ${safe(s.vi)}</p>${(s.grammar||[]).map(g=>`<div class="gram"><strong>${safe(g.pattern)}</strong><p><b>Cấu trúc:</b> ${safe(g.structure)}</p><p><b>Ý nghĩa:</b> ${safe(g.meaning)}</p><p><b>Cách dùng trong câu:</b> ${safe(g.usage)}</p><div class="jp">${ruby(g.example)}</div><p>${safe(g.exampleVi)}</p><div class="source">${safe((()=>{let x=library.grammar.find(x=>x.id===g.source);return x?`${x.source} · trang ${x.page}`:g.source||'Bổ sung'})())}</div></div>`).join('')||'<p class="muted">Không có mẫu trọng tâm được nhận diện; đối chiếu bản dịch.</p>'}${(s.vocab||[]).length?`<p><b>Từ vựng:</b> ${(s.vocab||[]).map(v=>ruby(v.ja)+' — '+safe(v.vi)).join(' · ')}</p>`:''}</article>`).join('');$('analysis').hidden=!state.revealed;$('reveal').textContent=state.revealed?'Ẩn phần giải thích':'Xem dịch & giải thích từng câu';bindOjadButtons();}
$('reveal').onclick=()=>{state.revealed=!state.revealed;save();$('analysis').hidden=!state.revealed;document.querySelectorAll('.solution').forEach(x=>x.hidden=!state.revealed);$('reveal').textContent=state.revealed?'Ẩn phần giải thích':'Xem dịch & giải thích từng câu';if(state.revealed)$('analysis').scrollIntoView({behavior:'smooth'})};$('pause').onclick=()=>{running=!running;timer()};$('newLesson').onclick=()=>{if(!confirm('Tạo bài khác cùng kỹ năng hôm nay? Thời gian đã học vẫn được giữ.'))return;running=false;state.lesson=null;state.revealed=false;answers={};save();chooseFocus();renderStudy()};
function renderLibrary(){$('libraryCount').textContent=`${library.grammar.length} mục ngữ pháp · ${library.vocabCount} mục từ đã học`;$('sources').textContent='Tài liệu: '+[...library.sources,...library.imports].map(x=>`${x.name} (${x.pages} trang/phần)`).join(' · ');let q=$('search').value.toLowerCase();$('grammarList').innerHTML=library.grammar.filter(x=>[x.pattern,x.meaning,x.source].join(' ').toLowerCase().includes(q)).map(x=>`<details class="libraryitem"><summary>${safe(x.pattern)} — ${safe(x.meaning)}</summary><div class="source">${safe(x.source)} · ${x.page?'trang '+x.page:'mục nhập thêm'} · Đã gặp trong ${state.focusCounts[x.id]||0} bài đủ 5 phút</div><pre>${safe(x.context)}</pre></details>`).join('')}
$('search').oninput=renderLibrary;$('importBtn').onclick=async()=>{let b=$('importBtn');let files=[...$('files').files];if(!files.length){$('importStatus').textContent='Chọn file trước.';return}b.disabled=true;let messages=[];for(let f of files){try{if(f.size>25000000)throw Error('File quá lớn');let data=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});let r=await api('import',{name:f.name,kind:$('importKind').value,data});messages.push('✓ '+r.name+' · '+r.count+' phần')}catch(e){messages.push('✗ '+f.name+' · '+e.message)}$('importStatus').textContent=messages.join(' | ')}b.disabled=false;await loadLibrary()};
$('addGrammar').onclick=async()=>{try{await api('grammar',{pattern:$('newPattern').value,meaning:$('newMeaning').value,context:$('newContext').value});['newPattern','newMeaning','newContext'].forEach(x=>$(x).value='');$('importStatus').textContent='Đã thêm mẫu.';await loadLibrary()}catch(e){$('importStatus').textContent=e.message}};
function renderHistory(){let days=Object.entries(state.days).sort((a,b)=>b[0].localeCompare(a[0]));let complete=days.filter(([d,x])=>x.seconds>=300);let streak=0,d=parseDate(date);if(!state.days[date]?.complete)d.setDate(d.getDate()-1);while(state.days[today(d)]?.complete){streak++;d.setDate(d.getDate()-1)}$('metrics').innerHTML=[['Ngày hoàn thành',complete.length],['Chuỗi ngày liên tiếp',streak],['Phút đã học',Math.floor(days.reduce((s,[d,x])=>s+x.seconds,0)/60)]].map(([n,v])=>`<div class="metric"><span class="muted">${n}</span><strong>${v}</strong></div>`).join('');let now=parseDate(date),first=new Date(now.getFullYear(),now.getMonth(),1),n=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();$('calendar').innerHTML=['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<span class="muted day">${x}</span>`).join('')+'<span></span>'.repeat((first.getDay()+6)%7)+Array.from({length:n},(_,i)=>{let k=today(new Date(now.getFullYear(),now.getMonth(),i+1));return `<span class="day ${state.days[k]?.complete?'done':''} ${k===date?'today':''}">${i+1}</span>`}).join('');$('historyList').innerHTML=days.map(([d,x])=>`<div class="historyrow"><span>${safe(d)} · ${names[x.step%3]}</span><span>${fmt(x.seconds)} · ${x.complete?'✓ Đã học':'Chưa đủ'}</span></div>`).join('')}
$('exportProgress').onclick=()=>{let url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='nihongo-progress.json';a.click();URL.revokeObjectURL(url)};
$('restore').onchange=async()=>{try{let x=JSON.parse(await $('restore').files[0].text());if(!x.days||typeof x.days!=='object'||!Number.isInteger(x.step))throw Error('File không hợp lệ');if(!confirm('Thay thế tiến độ hiện tại?'))return;state=x;state.focusCounts??={};state.newVocab??={};state.ignoredVocab??={};state.vocabLessonSeq??=0;running=false;initDay();save();location.reload()}catch(e){alert(e.message)}};
function hasAIConfig(){return !!(LocalEngine.MODEL_LIST.includes(config.model)&&config.key&&config.provider==='gemini');}
function showFallback(){ $('fallbackBox').hidden=$('provider').value!=='gemini'; }
function showConfig(){ $('provider').value=config.provider;$('model').value=config.model;$('key').value=config.key;$('autoFallback').checked=config.autoFallback;showFallback(); }
$('provider').onchange=showFallback;
showConfig();
$('saveSettings').onclick=()=>{const next={provider:$('provider').value,model:$('model').value.trim(),key:$('key').value.trim(),autoFallback:$('autoFallback').checked};if(!LocalEngine.MODEL_LIST.includes(next.model)||!next.key||next.provider!=='gemini'){$('settingsStatus').textContent='Nhập model và API key hợp lệ.';return;}try{localStorage.setItem(CONFIG_KEY,JSON.stringify(next));config=next;$('aiRuntime').hidden=true;sessionStorage.removeItem('nihongo-config');$('settingsStatus').textContent='Đã lưu riêng trên trình duyệt này, kể cả khi đóng tab; không đồng bộ sang thiết bị khác. Tạo bài để kiểm tra kết nối.';}catch(e){$('settingsStatus').textContent='Không lưu được cấu hình: '+e.message;}};
$('clearSettings').onclick=()=>{try{localStorage.removeItem(CONFIG_KEY);sessionStorage.removeItem('nihongo-config');config=emptyConfig();$('aiRuntime').hidden=true;showConfig();$('settingsStatus').textContent='Đã xóa cấu hình AI trên trình duyệt này.';}catch(e){$('settingsStatus').textContent='Không xóa được cấu hình: '+e.message;}};
window.addEventListener('storage',e=>{if(e.key===CONFIG_KEY||e.key===null){try{config=parseConfig(localStorage.getItem(CONFIG_KEY));showConfig();$('settingsStatus').textContent='Cấu hình AI đã được cập nhật từ tab khác.';}catch(e){console.warn(e);}}});
// Vocabulary module is loaded before startup; existing v0.1 progress key is preserved.

