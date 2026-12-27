'use strict';
// Luyện ngữ pháp kiểu JLPT (問題1 文法形式の判断 · 問題2 文の組み立て · 問題3 文章の文法).
// Mỗi ngày 3 dạng × 5 câu. Mẫu ngữ pháp lấy ngẫu nhiên từ toàn bộ kho ngữ pháp, ưu tiên mẫu ít gặp.
// Dữ liệu lưu riêng trong localStorage, không thay đổi tiến độ học hay thời gian học.
const GrammarDrill=(()=>{
 const KEY=(typeof SCOPE==='string'?SCOPE:'nihongo-pages-v1:')+'grammar-drill-v1';
 const PER=5, TYPES=['form','order','passage'];
 const INFO={
  form:{label:'問題1',name:'Chọn ngữ pháp đúng',jp:'文法形式の判断',guide:'Chọn từ / cụm từ thích hợp nhất để điền vào （　）.'},
  order:{label:'問題2',name:'Sắp xếp câu',jp:'文の組み立て',guide:'Sắp xếp 4 cụm thành câu đúng, rồi chọn cụm đặt vào vị trí ★.'},
  passage:{label:'問題3',name:'Ngữ pháp trong đoạn văn',jp:'文章の文法',guide:'Đọc đoạn văn và chọn phương án thích hợp nhất cho các chỗ trống 1 – 5.'}
 };
 const str=x=>typeof x==='string'?x:'';
 const strip=x=>str(x).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // AI đôi khi tách cách đọc theo từng chữ: [先生|せん|せい] → gộp thành [先生|せんせい].
 const fixRuby=s=>str(s).replace(/\[([^\[\]|]+)((?:\|[^\[\]|]*){2,})\]/g,(_,b,r)=>'['+b+'|'+r.split('|').join('')+']');
 const jp=s=>esc(fixRuby(s)).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>');
 const day=()=>typeof today==='function'?today():new Date().toISOString().slice(0,10);
 const shuffle=(a,rand=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

 let savedRaw=null;
 function load(){try{savedRaw=localStorage.getItem(KEY);const x=JSON.parse(savedRaw||'null');if(x&&typeof x==='object')return {history:{},counts:{},...x};}catch{}return {history:{},counts:{}};}
 let data=load(),busy=false,grammar=[];
 // Tab khác vừa ghi: gộp vào trước khi lưu, không đè mất.
 function takeOtherTab(){
  let raw;try{raw=localStorage.getItem(KEY);}catch{return false;}if(!raw||raw===savedRaw)return false;
  try{const theirs={history:{},counts:{},...JSON.parse(raw)},base=savedRaw?{history:{},counts:{},...JSON.parse(savedRaw)}:undefined;const out=SyncMerge.mergeDrill(base,data,theirs);data={date:day(),targets:null,sections:[null,null,null],answers:{},submitted:[false,false,false],...out};savedRaw=raw;return true;}catch{return false;}
 }
 function save(){takeOtherTab();try{const raw=JSON.stringify(data);localStorage.setItem(KEY,raw);savedRaw=raw;return true;}catch(e){setStatus('Không lưu được bài luyện: '+e.message);return false;}}
 function fresh(){data={history:data.history||{},counts:data.counts||{},date:day(),targets:null,sections:[null,null,null],answers:{},submitted:[false,false,false]};}
 // Bộ đề cũ được giữ tới khi bấm tạo bài mới: làm qua 0 giờ vẫn nộp được và vẫn xem lại được lời giải.
 const old=()=>data.date!==day(),empty=()=>!data.sections?.some(Boolean);
 function roll(){if(old()&&empty())fresh();}
 roll();

 // Random từ toàn bộ kho (không giới hạn ở 5 mẫu trọng tâm), ưu tiên mẫu đã luyện ít lần.
 function pickTargets(rows){
  const valid=rows.filter(g=>g&&typeof g.id==='string'&&typeof g.pattern==='string'&&g.pattern.trim());
  if(!valid.length)return [];
  const count=id=>Number.isFinite(data.counts[id])?data.counts[id]:0;
  const ranked=shuffle(valid).sort((a,b)=>count(a.id)-count(b.id));
  const out=[];while(out.length<PER*TYPES.length)out.push(...ranked.slice(0,PER*TYPES.length-out.length));
  return out.map(g=>g.id);
 }
 const targetInfo=id=>{const g=grammar.find(x=>x.id===id);return g?{id:g.id,pattern:g.pattern,meaning:str(g.meaning)}:null;};

 const SYSTEM='Bạn là người ra đề thi JLPT N3 phần 文法 cho người Việt học tiếng Nhật. Luôn trả về đúng một JSON object, không markdown. Đề tự soạn, không sao chép đề thi thật, câu tiếng Nhật tự nhiên như đề JLPT chính thức. Mỗi câu hỏi chỉ có DUY NHẤT một đáp án đúng; các phương án sai phải trông hợp lý (cùng loại từ, gần nghĩa, sai thể chia, sai trợ từ…) nhưng chắc chắn sai trong ngữ cảnh. Trước khi trả lời, tự kiểm tra lại từng đáp án và đảm bảo không có phương án sai nào cũng đúng. Ghi Furigana dạng [漢字|かな] cho mọi từ có kanji trong câu hỏi, phương án và đoạn văn; mỗi cặp ngoặc chỉ có ĐÚNG MỘT dấu | và cách đọc của cả từ viết liền, ví dụ [先生|せんせい], [指導者|しどうしゃ], tuyệt đối không tách thành [先生|せん|せい]; okurigana để ngoài ngoặc, ví dụ [食|た]べる; không dùng HTML. Phần giải thích viết bằng tiếng Việt, tên thể và thuật ngữ bằng tiếng Việt (V thể từ điển, V thể て, V thể ない, danh từ, tính từ い/な…), giữ nguyên mẫu tiếng Nhật. Không chen kanji vào giữa từ tiếng Việt (viết "thể sai khiến", không viết lẫn chữ Hán). Hệ thống sẽ xáo trộn các phương án, nên trong mọi lời giải TUYỆT ĐỐI không ghi số thứ tự hay chỉ số của phương án hoặc cụm từ; khi cần thì gọi bằng chính chữ tiếng Nhật của nó.';
 const TARGET_RULE=t=>t.length?'Câu hỏi thứ i (i từ 0) phải kiểm tra đúng mẫu targets[i]; trường "target" ghi đúng id của mẫu đó. Mẫu có thể chia theo ngữ cảnh nhưng phải đúng cấu trúc và nghĩa ghi trong kho.':'Kho ngữ pháp trống: tự chọn 5 mẫu ngữ pháp N3 khác nhau, trường "target" ghi tên mẫu.';
 const PROMPT={
  form:t=>({task:'問題1 文法形式の判断: 5 câu trắc nghiệm, mỗi câu có đúng một chỗ trống ghi là （　） (ngoặc toàn góc chứa một khoảng trắng toàn góc). Chỗ trống là phần ngữ pháp của mẫu mục tiêu. Mỗi câu có đúng 4 phương án khác nhau, đúng một phương án có correct = true.',rule:TARGET_RULE(t),targets:t,format:{questions:[{target:'id mẫu',stem:'câu tiếng Nhật có đúng một （　）',options:[{text:'phương án, không đánh số',correct:'true nếu là đáp án đúng, ngược lại false',why:'một câu: vì sao dùng được hoặc không dùng được trong câu này'}],translation:'dịch tiếng Việt câu hoàn chỉnh',explanation:'cấu trúc và ý nghĩa của mẫu ngữ pháp đúng; không bàn về phương án sai ở đây'}]}}),
  order:t=>({task:'問題2 文の組み立て: 5 câu sắp xếp. Mỗi câu gồm phần đầu (before), 4 cụm ngắn cần sắp xếp (parts), phần cuối (after). Ghép before + 4 cụm theo đúng thứ tự + after thành một câu tự nhiên duy nhất. Chỉ có một thứ tự đúng. Mẫu mục tiêu phải nằm trong 4 cụm. Mỗi cụm 1–3 từ, không trùng nhau.',rule:TARGET_RULE(t),targets:t,format:{questions:[{target:'id mẫu',before:'phần đầu câu (có thể rỗng)',after:'phần cuối câu, thường kết thúc bằng 。',parts:['đúng 4 cụm, liệt kê theo ĐÚNG thứ tự trong câu (hệ thống sẽ tự xáo trộn)'],translation:'dịch tiếng Việt câu hoàn chỉnh',explanation:'vì sao các cụm nối với nhau theo thứ tự đó, cấu trúc và ý nghĩa mẫu ngữ pháp; không nhắc vị trí ★ vì vị trí ★ do hệ thống chọn'}]}}),
  passage:t=>({task:'問題3 文章の文法: một đoạn văn 300–450 ký tự (bài viết, thư, bài luận ngắn của du học sinh…) với đúng 5 chỗ trống ghi là {{1}}, {{2}}, {{3}}, {{4}}, {{5}} theo thứ tự, mỗi dấu đúng một lần. Mỗi chỗ trống có đúng 4 phương án khác nhau, đúng một phương án có correct = true. Chỗ trống kiểm tra mẫu mục tiêu trong ngữ cảnh cả đoạn (có thể là liên từ, thể chia, mẫu câu).',rule:TARGET_RULE(t),targets:t,format:{title:'tiêu đề tiếng Nhật ngắn',passage:'đoạn văn có {{1}}…{{5}}',translation:'dịch tiếng Việt toàn đoạn sau khi điền đáp án đúng',questions:[{target:'id mẫu',options:[{text:'phương án, không đánh số',correct:'true nếu là đáp án đúng, ngược lại false',why:'một câu: vì sao dùng được hoặc không dùng được trong câu này'}],explanation:'cấu trúc, ý nghĩa của mẫu đúng và vì sao hợp với mạch đoạn văn; không bàn về phương án sai ở đây'}]}})
 };

 const ok4=a=>Array.isArray(a)&&a.length===4&&a.every(x=>typeof x==='string'&&strip(x).trim())&&new Set(a.map(x=>strip(x).trim())).size===4;
 const okText=(...xs)=>xs.every(x=>typeof x==='string'&&x.trim());
 // Xáo trộn phương án tại máy để vị trí đáp án đúng không bị lệch. Lời giải của từng phương án đi cùng phương án đó.
 const okOptions=a=>Array.isArray(a)&&ok4(a.map(o=>o?.text))&&a.every(o=>okText(o.why))&&a.filter(o=>o.correct===true).length===1;
 function remix(list){const a=shuffle(list);return {options:a.map(o=>o.text),why:a.map(o=>o.why),answer:a.findIndex(o=>o.correct===true)};}
 function normalize(type,r,targets){
  const qs=Array.isArray(r?.questions)?r.questions:[];if(qs.length!==PER)throw Error('AI trả '+qs.length+'/5 câu.');
  const tgt=(q,i)=>targets.length?targets[i]:str(q.target);
  if(type==='form')return {type,items:qs.map((q,i)=>{if(!okText(q?.stem,q?.translation,q?.explanation)||(strip(q.stem).match(/（　）/g)||[]).length!==1||!okOptions(q.options))throw Error('Câu '+(i+1)+' của 問題1 chưa hợp lệ.');return {target:tgt(q,i),stem:q.stem,...remix(q.options),translation:q.translation,explanation:q.explanation};})};
  if(type==='order')return {type,items:qs.map((q,i)=>{if(typeof q?.before!=='string'||!okText(q?.after,q?.translation,q?.explanation)||!ok4(q.parts))throw Error('Câu '+(i+1)+' của 問題2 chưa hợp lệ.');
   const parts=shuffle(q.parts),order=q.parts.map(p=>parts.indexOf(p));return {target:tgt(q,i),before:q.before,after:q.after,parts,order,star:Math.floor(Math.random()*4),translation:q.translation,explanation:q.explanation};})};
  const p=str(r?.passage);for(let n=1;n<=5;n++)if(p.split('{{'+n+'}}').length!==2)throw Error('Đoạn văn 問題3 thiếu hoặc lặp chỗ trống '+n+'.');
  if(!okText(p,r?.translation))throw Error('Đoạn văn 問題3 chưa hợp lệ.');
  return {type,title:str(r.title),passage:p,translation:r.translation,items:qs.map((q,i)=>{if(!okOptions(q?.options)||!okText(q.explanation))throw Error('Chỗ trống '+(i+1)+' của 問題3 chưa hợp lệ.');return {target:tgt(q,i),...remix(q.options),explanation:q.explanation};})};
 }

 const $g=id=>document.getElementById(id);
 function setStatus(t){const el=$g('gdStatus');if(el)el.textContent=t;}
 async function generate(){
  if(busy)return;if(typeof hasAIConfig==='function'&&!hasAIConfig()){setStatus('Cần nhập API key Gemini trong Cài đặt AI để tạo bài.');return;}
  if(old()){const left=data.sections.filter((s,i)=>s&&!data.submitted[i]).length;if(left&&!confirm(`Bộ đề ngày ${shortDay(data.date)} còn ${left} phần chưa nộp. Thay bằng bộ đề hôm nay?`))return;fresh();save();}
  busy=true;render();const when=data.date;
  try{
   const lib=await LocalEngine.loadLib();grammar=Array.isArray(lib?.grammar)?lib.grammar:[];
   if(!data.targets){data.targets=pickTargets(grammar);save();}
   for(let i=0;i<TYPES.length;i++){
    if(data.sections[i])continue;const type=TYPES[i],ids=data.targets.slice(i*PER,i*PER+PER),targets=ids.map(targetInfo).filter(Boolean);
    let last='';
    for(let attempt=1;attempt<=2&&!data.sections[i];attempt++){
     setStatus(`AI đang soạn ${INFO[type].label} ${INFO[type].name} (${i+1}/3)${attempt>1?' · thử lại':''}…`);
     try{const r=await LocalEngine.callAI({...config},SYSTEM,PROMPT[type](targets.length===PER?targets:[]));if(data.date!==when)return;data.sections[i]=normalize(type,r,targets.length===PER?ids:[]);save();render();}
     catch(e){if(e instanceof SyntaxError||/chưa hợp lệ|AI trả|thiếu hoặc lặp/.test(e.message)){last=e.message;continue;}throw e;}
    }
    if(!data.sections[i])throw Error(last||'AI chưa tạo được '+INFO[type].label+'.');
   }
   setStatus('Đã tạo xong 3 dạng bài hôm nay. Đáp án do AI soạn, hãy đối chiếu phần giải thích.');
  }catch(e){setStatus(e.message+' · Phần đã tạo được giữ lại, bấm "Tiếp tục tạo bài" để thử tiếp.');}
  finally{busy=false;render();}
 }
 function answerOf(sec,item){return sec.type==='order'?item.order[item.star]:item.answer;}
 function submit(i){const sec=data.sections[i];if(!sec||data.submitted[i])return;const missing=sec.items.filter((_,j)=>!Number.isInteger(data.answers[i+'-'+j])).length;if(missing&&!confirm(`Còn ${missing} câu chưa chọn. Vẫn nộp bài?`))return;data.submitted[i]=true;
  if(data.submitted.every(Boolean)&&!data.history[data.date]){let correct=0,total=0;data.sections.forEach((s,a)=>s.items.forEach((it,b)=>{total++;if(data.answers[a+'-'+b]===answerOf(s,it))correct++;}));data.history[data.date]={correct,total};for(const id of new Set(data.targets||[]))data.counts[id]=(data.counts[id]||0)+1;}
  save();render();$g('gdSection'+i)?.scrollIntoView({behavior:'smooth',block:'start'});}
 function choose(i,j,k){if(data.submitted[i])return;data.answers[i+'-'+j]=k;save();}
 const shortDay=d=>d.split('-').reverse().slice(0,2).join('/');
 function regenerate(){if(busy)return;if(!confirm('Tạo bộ đề mới cho hôm nay? Bài và đáp án hiện tại sẽ bị thay thế, kết quả đã lưu trong lịch sử được giữ nguyên.'))return;fresh();save();render();generate();}

 function grammarChip(id){const g=targetInfo(id);return `<span class="chip" title="${esc(g?.meaning||'')}">Ngữ pháp: ${GrammarLink.name(g?g.pattern:id||'bổ sung',g?.id,jp(g?g.pattern:id||'bổ sung'))}${g?.meaning?' — '+esc(g.meaning):''}</span>`;}
 function options(i,j,item,sec,done){const ans=answerOf(sec,item),picked=data.answers[i+'-'+j];const list=sec.type==='order'?item.parts:item.options;
  return `<div class="gd-options" role="radiogroup">${list.map((o,k)=>`<label class="gd-opt${done?(k===ans?' correct':k===picked?' wrong':''):''}"><input type="radio" name="gd-${i}-${j}" value="${k}" data-gd="${i}-${j}" ${picked===k?'checked':''} ${done?'disabled':''}><span class="gd-num">${k+1}</span><span class="jp" lang="ja">${jp(o)}</span></label>`).join('')}</div>`;}
 // Đề tạo trước đây: lời giải ghi số phương án theo thứ tự cũ, trước khi xáo trộn. Dựa vào chữ đi kèm để đổi sang số đang hiện;
 // không chắc là phương án nào thì bỏ số, không để số sai.
 const REF=/(phương án|đáp án|lựa chọn)((?:\s+(?:số|thứ|đúng|sai|là))*\s*:?\s*)([0-4](?:\s*(?:,|và|\/|&)\s*[0-4])*)(?!\p{L}|\d|\.\d)/giu,REF_ORDER=RegExp(REF.source.replace('lựa chọn','lựa chọn|cụm'),REF.flags);
 function renumber(text,list,answer,order){
  text=str(text);const ref=order?REF_ORDER:REF;const bare=x=>strip(fixRuby(x)).replace(/[\s〜～~]/g,''),opts=list.map(bare),map={};
  const best=ok=>{let k=-1;opts.forEach((o,n)=>{if(ok(o)&&(k<0||o.length>opts[k].length))k=n;});return k;};
  const near=(m,at)=>{
   const tail=bare(text.slice(at+m[0].length,at+m[0].length+120)).replace(/^[(（「『"“”:：–—-]+/,''),k=best(o=>tail.startsWith(o));if(k>=0)return k;
   const head=bare(text.slice(Math.max(0,at-120),at)).replace(/[)）」』"“”(（:：–—-]+$/,'');return /[(（]\s*$/.test(text.slice(0,at))?best(o=>head.endsWith(o)):-1;};
  for(const m of text.matchAll(ref))if(m[3].length===1){const k=near(m,m.index);if(k>=0)map[m[3]]=k;else if(/đúng/i.test(m[2]))map[m[3]]??=answer;}
  const used=[...text.matchAll(ref)].flatMap(m=>m[3].match(/\d/g)),base=used.includes('0')?0:used.includes('4')?1:null;
  if(base!==null){const left=[0,1,2,3].map(n=>String(n+base)).filter(d=>map[d]===undefined),free=[0,1,2,3].filter(k=>!Object.values(map).includes(k));if(left.length===1&&free.length===1)map[left[0]]=free[0];}
  let out=text.replace(ref,(all,word,mid,nums)=>{const d=nums.match(/\d/g);return d.every(x=>map[x]!==undefined)?word+mid+nums.replace(/\d/g,x=>map[x]+1):word+mid.trimEnd();});
  // Dạng liệt kê không có chữ "phương án": "1. ように", "0 (ように)".
  out=out.replace(/(^|[^\d\p{L}])([0-4])(\s*[.:)）(（「『"“–-]+\s*)/gu,(all,pre,d,sep,at)=>{const tail=bare(out.slice(at+all.length,at+all.length+120)),k=best(o=>tail.startsWith(o));return k<0?all:pre+(k+1)+sep;});
  if(order)out=out.replace(/(^|[^\d])([0-4](?:\s*(?:→|->|⇒|=>|–|-|,|>)\s*[0-4]){3})(?!\d)/g,(all,pre,seq)=>/^(0123|1234)$/.test(seq.match(/\d/g).sort().join(''))?pre+order.map(k=>k+1).join(' → '):all);
  return out;
 }
 function whyList(item,ans){
  if(!Array.isArray(item.why)||item.why.length!==4||!item.why.every(x=>str(x).trim()))return '';
  return `<ul class="gd-why">${item.options.map((o,k)=>`<li class="${k===ans?'ok':'ng'}"><b class="gd-num">${k+1}</b><div><span class="jp" lang="ja">${jp(o)}</span> ${k===ans?'✓':'✗'}<br>${GrammarLink.prose(fixRuby(renumber(item.why[k],item.options,ans)),{furigana:true})}</div></li>`).join('')}</ul>`;
 }
 function result(i,j,item,sec){const ans=answerOf(sec,item),picked=data.answers[i+'-'+j],right=picked===ans;const list=sec.type==='order'?item.parts:item.options;
  const full=sec.type==='order'?`<p><b>Câu đúng:</b> <span class="jp" lang="ja">${jp(item.before)}${item.order.map((k,n)=>n===item.star?`<mark class="form-hl">${jp(item.parts[k])}</mark>`:jp(item.parts[k])).join('')}${jp(item.after)}</span></p><p class="muted">Thứ tự: ${item.order.map(k=>k+1).join(' → ')}</p>`:'';
  return `<div class="gd-result ${right?'ok':'ng'}"><strong>${right?'✓ Đúng':Number.isInteger(picked)?'✗ Sai':'— Chưa chọn'}</strong> · Đáp án: <b>${ans+1}</b> <span class="jp" lang="ja">${jp(list[ans])}</span>${full}${item.translation?`<p><b>Dịch:</b> ${esc(item.translation)}</p>`:''}<p class="gd-expl">${GrammarLink.prose(fixRuby(renumber(item.explanation,list,ans,item.order)),{furigana:true})}</p>${sec.type==='order'?'':whyList(item,ans)}${grammarChip(item.target)}</div>`;}
 function question(i,j,item,sec){const done=data.submitted[i];let stem='';
  if(sec.type==='form')stem=`<div class="jp gd-stem" lang="ja">${jp(item.stem).replace('（　）','<span class="gd-blank">（　　　）</span>')}</div>`;
  if(sec.type==='order')stem=`<div class="jp gd-stem" lang="ja">${jp(item.before)}${[0,1,2,3].map(n=>`<span class="gd-slot${n===item.star?' star':''}">${n===item.star?'★':''}</span>`).join('')}${jp(item.after)}</div>`;
  return `<div class="gd-q"><div class="gd-qhead"><span class="form-num">${sec.type==='passage'?j+1:i*PER+j+1}</span>${sec.type==='passage'?'<span class="muted">Chỗ trống '+(j+1)+'</span>':''}</div>${stem}${options(i,j,item,sec,done)}${done?result(i,j,item,sec):''}</div>`;}
 function section(i){const type=TYPES[i],info=INFO[type],sec=data.sections[i];
  if(!sec)return `<div class="panel gd-section"><span class="eyebrow">${info.label} · ${esc(info.jp)}</span><h3>${esc(info.name)}</h3><p class="muted">${busy?'Đang chờ AI soạn…':'Chưa tạo.'}</p></div>`;
  const done=data.submitted[i],score=done?sec.items.filter((it,j)=>data.answers[i+'-'+j]===answerOf(sec,it)).length:0;
  const passage=type==='passage'?`<div class="gd-passage">${sec.title?`<h4 class="jp" lang="ja">${jp(sec.title)}</h4>`:''}<div class="jp" lang="ja">${jp(sec.passage).replace(/\{\{([1-5])\}\}/g,'<span class="gd-blank">　$1　</span>').replace(/\n/g,'<br>')}</div>${done?`<details class="gd-trans"><summary>Dịch đoạn văn</summary><p>${esc(sec.translation)}</p></details>`:''}</div>`:'';
  return `<div class="panel gd-section" id="gdSection${i}"><div class="sectionhead"><div><span class="eyebrow">${info.label} · ${esc(info.jp)}</span><h3>${esc(info.name)}</h3></div>${done?`<span class="gd-score">${score}/${PER}</span>`:''}</div><p class="muted">${esc(info.guide)}</p>${passage}${sec.items.map((it,j)=>question(i,j,it,sec)).join('')}${done?'':`<div class="row"><button type="button" class="primary" data-gd-submit="${i}">Nộp bài ${info.label}</button></div>`}</div>`;}
 function render(){
  const root=$g('grammarDrill');if(!root)return;if(!busy)roll();
  const past=old(),made=data.sections.filter(Boolean).length,all=made===3&&!past,h=data.history[data.date],left=data.sections.filter((s,i)=>s&&!data.submitted[i]).length;
  const recent=Object.entries(data.history).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7);
  $g('gdHead').innerHTML=`<div class="sectionhead"><div><span class="eyebrow">${esc(day())} · 3 DẠNG · ${PER*3} CÂU</span><h3>Luyện ngữ pháp hôm nay</h3></div><div class="row compact">${all?`<button type="button" class="secondary" id="gdRegen" ${busy?'disabled':''}>Tạo bộ đề khác</button>`:`<button type="button" class="primary" id="gdGen" ${busy?'disabled':''}>${made&&!past?'Tiếp tục tạo bài':'Tạo bài hôm nay'}</button>`}</div></div>
   <p class="muted">Mỗi ngày 3 dạng bài như phần 文法 của đề JLPT, mỗi dạng 5 câu. Mẫu ngữ pháp được chọn ngẫu nhiên từ toàn bộ kho ngữ pháp (${grammar.length||'…'} mẫu), ưu tiên mẫu bạn luyện ít. Mỗi câu có giải thích sau khi nộp bài.</p>
   ${past?`<p class="gd-past">Bên dưới là bộ đề ngày <b>${shortDay(data.date)}</b>${left?`, còn ${left} phần chưa nộp`:''}. Bạn vẫn có thể ${left?'làm tiếp':'xem lại lời giải'}. Bấm <b>Tạo bài hôm nay</b> khi muốn chuyển sang bộ đề mới.</p>`:''}
   ${h?`<p class="gd-total">Kết quả ${past?'ngày '+shortDay(data.date):'hôm nay'}: <b>${h.correct}/${h.total}</b> câu đúng</p>`:''}
   ${recent.length?`<details><summary>Lịch sử 7 ngày gần nhất</summary>${recent.map(([d,x])=>`<div class="historyrow"><span>${esc(d)}</span><span>${x.correct}/${x.total}</span></div>`).join('')}</details>`:''}`;
  $g('gdSections').innerHTML=data.targets||made?[0,1,2].map(section).join(''):'';
  $g('gdGen')?.addEventListener('click',generate);$g('gdRegen')?.addEventListener('click',regenerate);
  root.querySelectorAll('[data-gd]').forEach(el=>el.addEventListener('change',()=>{const [i,j]=el.dataset.gd.split('-').map(Number);choose(i,j,Number(el.value));}));
  root.querySelectorAll('[data-gd-submit]').forEach(b=>b.addEventListener('click',()=>submit(Number(b.dataset.gdSubmit))));
 }
 LocalEngine.loadLib().then(l=>{grammar=Array.isArray(l?.grammar)?l.grammar:[];render();}).catch(()=>render());
 document.querySelector('.nav[data-view="grammarPractice"]')?.addEventListener('click',()=>{if(!busy)takeOtherTab();LocalEngine.loadLib().then(l=>{grammar=Array.isArray(l?.grammar)?l.grammar:[];render();}).catch(()=>render());});
 render();
 return {render,generate,normalize,renumber,pickTargets,busy:()=>busy,reload:()=>{data=load();if(!data.sections)fresh();render();},
  backup:()=>JSON.parse(JSON.stringify(data)),restore:x=>{if(!x||typeof x!=='object'||!x.history||typeof x.history!=='object')return;const n=v=>Number.isFinite(v)?v:0;data={counts:{},...x,history:Object.fromEntries(Object.entries(x.history).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&v).map(([k,v])=>[k,{correct:n(v.correct),total:n(v.total)}]))};if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!Array.isArray(data.sections)||!data.answers||!Array.isArray(data.submitted))fresh();savedRaw=localStorage.getItem(KEY);save();}};

})();
