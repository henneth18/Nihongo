'use strict';
state.newVocab??={};state.ignoredVocab??={};state.vocabLessonSeq??=0;
function isIgnored(key){return Object.hasOwn(state.ignoredVocab,key)}
function visibleWords(l){return (l?.newWords||[]).filter(w=>!isIgnored(w.key)&&!state.newVocab[w.key]?.learned)}
function ignoreWord(key){const r=state.newVocab[key]||state.lesson?.newWords?.find(w=>w.key===key);if(!r)return;state.ignoredVocab[key]={...r,wasSaved:!!state.newVocab[key]};delete state.newVocab[key];save();}
function restoreWord(key){if(!isIgnored(key))return;const r=state.ignoredVocab[key];delete state.ignoredVocab[key];if(r.wasSaved!==false){const {wasSaved,...old}=r;state.newVocab[key]=old;}save();}
const scanInFlight=new WeakSet(), glossInFlight=new WeakSet();
function nextVocabId(){state.vocabLessonSeq++;return Date.now().toString(36)+'-'+state.vocabLessonSeq+'-'+Math.random().toString(36).slice(2,8)}
function canGloss(){return hasAIConfig()}
function notebookRows(){return Object.values(state.newVocab||{}).filter(r=>!isIgnored(r.key))}
function rowMeaning(w){return w.meaning||state.newVocab[w.key]?.meaning||''}
function noteWords(l){
  // Called only by the explicit Save button. Repeated saves are idempotent.
  const id=l.vocabId;for(const w of visibleWords(l)){
    let r=state.newVocab[w.key];if(!r)r=state.newVocab[w.key]={key:w.key,word:w.word,reading:w.reading,meaning:w.meaning||'',learned:false,first:today(),last:today(),lessons:{}};
    r.lessons??={};r.lessons[id]={count:w.count,examples:w.examples,title:l.title||names[state.step%3],mode:l.mode,date:l.vocabDate||today()};r.last=today();if(w.meaning)r.meaning=w.meaning;
  }save();
}
function exportWords(rows,name){const cell=x=>String(x??'').replace(/[\r\n\t]+/g,' ');const lines=rows.map(r=>[r.word,'',currentVocabReading(r),r.meaning,'','',r.examples?.[0]?.sentence||Object.values(r.lessons||{}).flatMap(x=>x.examples||[])[0]?.sentence||'',''].map(cell).join('\t'));const u=URL.createObjectURL(new Blob(['#separator:tab\n#html:false\n'+lines.join('\n')],{type:'text/tab-separated-values;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function currentVocabReading(w){return typeof FuriRules==='undefined'?w.reading:FuriRules.reading(w.word,w.reading||'')}
function displayWord(w){const r=currentVocabReading(w);return r&&w.word!==r?`<ruby>${safe(w.word)}<rt>${safe(r)}</rt></ruby>`:safe(w.word)}
// Vocabulary-only speech. No Gemini request, storage changes or sentence playback.
let activeVocabVoice=null;
const vocabSpeakerIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>';
const vocabStopIcon='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
function vocabVoiceText(w){
 const reading=String(currentVocabReading(w)||'').normalize('NFKC').trim();
 // Only use an unambiguous kana reading, not a list of alternatives or annotations.
 return /^[ぁ-ゖァ-ヺー]+$/u.test(reading)?reading:String(w.word||'').trim();
}
function vocabVoiceButton(w){return `<button type="button" class="secondary vocab-voice" data-vocab-voice="${safe(vocabVoiceText(w))}" aria-label="Nghe phát âm ${safe(w.word)}" aria-pressed="false" title="Nghe phát âm từ vựng">${vocabSpeakerIcon}</button><span class="vocab-voice-status" role="status" aria-live="polite"></span>`;}
function voiceStatus(b,msg){const status=b.nextElementSibling;if(status)status.textContent=msg;}
function voiceButtonState(b,on){b.innerHTML=on?vocabStopIcon:vocabSpeakerIcon;b.setAttribute('aria-pressed',String(on));b.title=on?'Dừng phát âm':'Nghe phát âm từ vựng';b.setAttribute('aria-label',on?'Dừng phát âm':(b.dataset.idleLabel||'Nghe phát âm từ vựng'));}
function stopVocabVoice(){const old=activeVocabVoice;if(!old)return;activeVocabVoice=null;clearTimeout(old.timeout);voiceButtonState(old.button,false);try{window.speechSynthesis.cancel()}catch(e){/* browser speech unavailable */}}
function playVocabVoice(b){
 if(activeVocabVoice?.button===b){stopVocabVoice();return;}
 stopVocabVoice();voiceStatus(b,'');
 const text=b.dataset.vocabVoice;
 if(!text)return;
 if(!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=='function'){voiceStatus(b,'Trình duyệt này chưa hỗ trợ phát âm.');return;}
 let item;
 try{
  const synth=window.speechSynthesis, voices=synth.getVoices();
  const japanese=voices.filter(v=>/^ja(?:[-_]|$)/i.test(v.lang));
  const voice=japanese.find(v=>v.localService&&/^ja[-_]JP$/i.test(v.lang))||japanese.find(v=>v.localService)||japanese.find(v=>/^ja[-_]JP$/i.test(v.lang))||japanese[0];
  if(voices.length&&!voice){voiceStatus(b,'Chưa có giọng tiếng Nhật. Hãy thêm giọng Japanese (ja-JP) trong thiết bị hoặc thử trình duyệt khác.');return;}
  const u=new window.SpeechSynthesisUtterance(text);u.lang='ja-JP';if(voice)u.voice=voice;u.rate=0.9;
  item={button:b,utterance:u,timeout:null};activeVocabVoice=item;voiceButtonState(b,true);
  function finish(msg=''){if(activeVocabVoice!==item)return;activeVocabVoice=null;clearTimeout(item.timeout);voiceButtonState(b,false);voiceStatus(b,msg);}
  u.onend=()=>finish();u.onerror=e=>finish(e.error==='canceled'||e.error==='interrupted'?'':'Không phát được giọng Nhật. Kiểm tra giọng đọc và âm lượng của thiết bị.');
  item.timeout=setTimeout(()=>{if(activeVocabVoice!==item)return;stopVocabVoice();voiceStatus(b,'Không nhận được phản hồi giọng đọc. Thử lại hoặc kiểm tra giọng tiếng Nhật.');},15000);
  synth.speak(u);
 }catch(e){if(item&&activeVocabVoice===item)stopVocabVoice();voiceStatus(b,'Không phát được giọng Nhật trên thiết bị này.');}
}
window.addEventListener('pagehide',stopVocabVoice);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVocabVoice()});
function vocabCard(w,examples,count,notebook=false){const r=state.newVocab[w.key]||w;return `<article class="wordcard"><div class="wordhead"><div><div class="vocab-wordline"><div class="jp wordjp" lang="ja">${displayWord(w)}</div>${vocabVoiceButton(w)}</div><div class="muted">${safe(currentVocabReading(w)||'')} · ${count} lần gặp${r.learned?' · Đã thuộc':state.newVocab[w.key]?' · Đã lưu':' · Chưa lưu'}</div></div><div class="row">${state.newVocab[w.key]?`<button class="secondary" data-learn="${safe(w.key)}">${r.learned?'Ôn lại':'Đánh dấu đã thuộc'}</button>`:''}<button class="secondary ignorebtn" data-ignore="${safe(w.key)}" title="Ẩn từ này khỏi sổ từ mới và các bài sau">Bỏ từ vựng</button></div></div><label>Nghĩa tiếng Việt (có thể sửa)</label><input class="wordmeaning" data-meaning="${safe(w.key)}" value="${safe(rowMeaning(w))}" placeholder="Chưa có nghĩa · dùng AI hoặc nhập tay"><details><summary>Câu gốc (${examples.length})</summary>${examples.map(e=>`<div class="wordexample"><div class="muted">${safe(e.title?e.title+' · ':'')}${safe(e.ref||'')}${e.date?' · '+safe(e.date):''}</div><div lang="ja">${safe(e.sentence)}${e.surface&&e.surface!==w.word?` <span class="muted">(${safe(e.surface)})</span>`:''}</div></div>`).join('')}</details></article>`}
function wireVocab(root){root.querySelectorAll('[data-vocab-voice]').forEach(b=>{b.dataset.idleLabel=b.getAttribute('aria-label');b.onclick=()=>playVocabVoice(b)});root.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>{let r=state.newVocab[b.dataset.learn];if(!r)return;r.learned=!r.learned;save();renderLessonVocab();renderNotebook()});root.querySelectorAll('[data-ignore]').forEach(b=>b.onclick=()=>{ignoreWord(b.dataset.ignore);renderLessonVocab();renderNotebook()});root.querySelectorAll('[data-restore-word]').forEach(b=>b.onclick=()=>{restoreWord(b.dataset.restoreWord);renderLessonVocab();renderNotebook()});root.querySelectorAll('[data-meaning]').forEach(el=>el.onchange=()=>{let r=root===$('lessonVocab')?state.lesson?.newWords?.find(w=>w.key===el.dataset.meaning):state.newVocab[el.dataset.meaning];if(r){r.meaning=el.value.trim();save();}})}
function renderLessonVocab(){const l=state.lesson;if(!l)return;const words=visibleWords(l),saved=words.filter(w=>!!state.newVocab[w.key]).length;const ready=Array.isArray(l.newWords)&&l.vocabScanVersion===2&&!l.vocabError&&!scanInFlight.has(l);$('vocabScanStatus').textContent=l.vocabError||(!ready?'Đang đối chiếu với kho từ đã học…':`${words.length} từ mới trong bài · ${saved} đã lưu · ${words.length-saved} chưa lưu · ${library.vocabCount||0} mục từ gốc. Chỉ lưu vào sổ khi bấm Lưu.`);$('lessonVocab').innerHTML=l.newWords?(words.length?words.map(w=>vocabCard(w,w.examples||[],w.count)).join(''):'<p>Không còn từ mới cần hiển thị trong bài này.</p>'):'';$('saveLessonVocab').disabled=!ready||!words.length;$('exportLessonVocab').disabled=!ready||!words.length;$('glossVocab').disabled=!ready||!words.some(w=>!rowMeaning(w))||glossInFlight.has(l);wireVocab($('lessonVocab'));}
async function ensureVocab(l,force=false){
 if(!l.vocabId){l.vocabId=nextVocabId();save()} if(scanInFlight.has(l))return;
 if(l.newWords&&l.vocabScanVersion===2&&!force){renderLessonVocab();return}
 if(l.vocabError&&l.vocabScanVersion===2&&!force){renderLessonVocab();return}
 const migrating=l.vocabScanVersion!==2&&Array.isArray(l.newWords);scanInFlight.add(l);l.vocabError='';l.vocabDate??=today();renderLessonVocab();
 try{let r=await api('vocab-scan',{lesson:l});const old=new Map((l.newWords||[]).map(w=>[w.key,w]));l.newWords=r.words.map(w=>({...w,meaning:old.get(w.key)?.meaning||state.newVocab[w.key]?.meaning||w.meaning||''}));l.vocabScanVersion=2;scanInFlight.delete(l);if(state.lesson===l)save();if(state.lesson===l)renderLessonVocab();if(view==='vocabulary')renderNotebook();if(!migrating&&canGloss()&&state.lesson===l)await fillGloss(l)}catch(e){l.vocabError='Không quét được từ: '+e.message;if(state.lesson===l){save();renderLessonVocab()}}finally{scanInFlight.delete(l);if(state.lesson===l)renderLessonVocab()}
}
async function fillGloss(l){if(!l||glossInFlight.has(l))return;if(!canGloss()){ $('vocabScanStatus').textContent='Cần cấu hình AI để bổ sung nghĩa tự động; bạn vẫn có thể nhập tay.';return}let missing=visibleWords(l).filter(w=>!rowMeaning(w));if(!missing.length)return;glossInFlight.add(l);renderLessonVocab();$('vocabScanStatus').textContent='AI đang bổ sung nghĩa tiếng Việt…';try{for(let i=0;i<missing.length;i+=60){let batch=missing.slice(i,i+60).filter(w=>!isIgnored(w.key));if(!batch.length)continue;let x=await api('vocab-gloss',{words:batch,config});for(let w of x.words||[]){if(isIgnored(w.key))continue;let current=l.newWords.find(a=>a.key===w.key);if(current&&!current.meaning)current.meaning=w.meaning;}save()} }catch(e){if(state.lesson===l)l.vocabGlossError='Không bổ sung được hết nghĩa: '+e.message}finally{glossInFlight.delete(l);if(state.lesson===l){renderLessonVocab();if(l.vocabGlossError){$('vocabScanStatus').textContent+=' · '+l.vocabGlossError;delete l.vocabGlossError}}if(view==='vocabulary')renderNotebook()}}
function renderNotebook(){const rows=notebookRows(), learned=rows.filter(r=>r.learned).length; $('vocabSummary').textContent=`${library.vocabCount||0} mục gốc · ${rows.length} từ đã ghi · ${rows.length-learned} cần ôn · ${learned} đã thuộc · ${Object.keys(state.ignoredVocab).length} đã bỏ qua`;let q=$('vocabSearch').value.trim().toLowerCase(),filter=$('vocabFilter').value;if(filter==='ignored'){const ignored=Object.values(state.ignoredVocab).filter(r=>[r.word,r.reading,r.meaning].join(' ').toLowerCase().includes(q));$('notebook').innerHTML=ignored.map(r=>`<article class="wordcard"><div class="wordhead"><div><div class="vocab-wordline"><div class="jp wordjp" lang="ja">${displayWord(r)}</div>${vocabVoiceButton(r)}</div><div class="muted">${safe(currentVocabReading(r)||'')} · ${safe(r.meaning||'')}</div></div><button class="secondary" data-restore-word="${safe(r.key)}">Khôi phục từ</button></div></article>`).join('')||'<p class="muted">Không có từ đã bỏ qua phù hợp.</p>';wireVocab($('notebook'));return;}let visible=rows.filter(r=>(filter==='all'||(filter==='learned')===Boolean(r.learned))&&[r.word,r.reading,r.meaning].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.last.localeCompare(a.last)||a.word.localeCompare(b.word,'ja'));$('notebook').innerHTML=visible.map(r=>{let lessons=Object.values(r.lessons||{});return vocabCard(r,lessons.flatMap(l=>(l.examples||[]).map(e=>({...e,title:l.title,date:l.date}))),lessons.reduce((n,l)=>n+l.count,0),true)}).join('')||'<p class="muted">Chưa có từ phù hợp. Hãy bấm Lưu từ mới trong bài để thêm vào sổ.</p>';wireVocab($('notebook'))}
$('rescanVocab').onclick=()=>{if(state.lesson)ensureVocab(state.lesson,true)};$('glossVocab').onclick=()=>fillGloss(state.lesson);$('vocabSearch').oninput=renderNotebook;$('vocabFilter').onchange=renderNotebook;
$('saveLessonVocab').onclick=()=>{const l=state.lesson;if(!l||l.vocabScanVersion!==2||l.vocabError||scanInFlight.has(l))return;noteWords(l);renderLessonVocab();if(view==='vocabulary')renderNotebook();};
$('exportLessonVocab').onclick=()=>{const l=state.lesson;if(!l||l.vocabScanVersion!==2||l.vocabError||scanInFlight.has(l))return;exportWords(visibleWords(l).map(w=>({...w,meaning:rowMeaning(w)})),'nihongo-tu-moi-bai-hien-tai.tsv');};
$('exportVocab').onclick=()=>exportWords(notebookRows().filter(r=>!r.learned),'nihongo-tu-moi.tsv');
loadLibrary().then(()=>{if(state.lesson&&state.lesson.vocabScanVersion!==2)ensureVocab(state.lesson,true);});try{renderStudy()}catch(e){console.error(e);state.lesson=null;state.lessonStep=-1;state.revealed=false;running=false;save();renderStudy();restoreReadingDraft();$('status').textContent='Đã mở lại ô tạo bài do dữ liệu bài cũ không hiển thị được: '+e.message;}

if(!hasAIConfig()){setView('settings');$('settingsStatus').textContent='Lần đầu trên trình duyệt này: nhập model và API key rồi lưu cấu hình.';}
