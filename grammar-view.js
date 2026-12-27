'use strict';
// Trình bày phần giải thích trong Kho ngữ pháp. Nội dung kho thường là chữ rút từ PDF (mỗi ô, mỗi dòng
// của slide thành một dòng rời), nên ở đây nhận dạng lại: mục, gạch đầu dòng, công thức, câu ví dụ.
// Chỉ thay đổi cách hiển thị; dữ liệu đã lưu giữ nguyên và luôn xem được ở "Văn bản gốc".
const GrammarView=(()=>{
 const JP='\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー々〆';
 const HAS_JP=new RegExp('['+JP+']','u'), JP_ALL=new RegExp('['+JP+']','gu');
 const JP_ITEM=new RegExp('^[～〜~]?['+JP+'～〜~・/／()（）…]{1,12}$','u');
 const BULLET=/^\s*([❖❑❏❒●•■□◆◇▪▫►▶➢➤✓✔★☆※○◎\uE000-\uF8FF*]|[-–—](?=\s|[^\d\s]))\s*/u;
 const LABEL=/^(Ý\s*nghĩa|Nghĩa|Cấu\s*trúc|Công\s*thức|Cách\s*(?:dùng|sử\s*dụng|nối|chia|kết\s*hợp)|Ví\s*dụ|VD|Chú\s*ý|Lưu\s*ý|Ghi\s*chú|Giải\s*thích|Phân\s*biệt|So\s*sánh|意味|接続|用法|使い方|例文?|注意|説明)\s*(?:\d{1,2}\s*)?(?:[:：]\s*|$)/iu;
 // V / N / A đứng riêng (không phải chữ đầu của một từ tiếng Việt như "Vì", "Nếu", "Anh").
 const SLOT=/^[(（【\[]?(?:[VNASＶＮＡＳ](?![\p{Ll}\p{Lu}])|Adj|Danh từ|Động từ|Tính từ|Thể |Mệnh đề)/u;
 const WORDS=/(?:Danh|Động|Tính) từ|Mệnh đề|[Tt]hể|thông thường|thường|từ điển|đuôi|quá khứ|phủ định|khẳng định|ngắn|bỏ|Adj|adj/gu;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text=s=>typeof GrammarLink==='object'?GrammarLink.prose(s):esc(s);

 // PDF làm mất dấu cách ngay sau các chữ như ể, ả, ị ("đểdiễn", "thịnhững"). Chỉ tách khi cả cụm
 // không phải một âm tiết tiếng Việt hợp lệ và hai phần tách ra đều hợp lệ.
 const ONSET='(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdđghklmnprstvx])?';
 const RHYME='(?:oa(?:ch|ng|nh|[cimnopty])?|oă(?:ng|[cmnt])|oe[not]?|oo(?:ng|c)|uyê[nt]|uy(?:nh|ch|[atnpu])?|uâ(?:ng|[nty])|uê(?:ch|nh)?|uơ|uô(?:ng|[cimnt])|ua|iê(?:ng|[cmnptu])|ia|yê(?:ng|[mntu])|y(?:nh|t)?|ươ(?:ng|[cimnptu])|ưa|ư(?:ng|[cimntu])?|a(?:ch|ng|nh|[cimnoptuy])?|ă(?:ng|[cmnpt])|â(?:ng|[cmnptuy])|e(?:ng|[cmnopt])?|ê(?:ch|nh|[mnptu])?|i(?:ch|nh|[mnptu])?|o(?:ng|[cimnpt])?|ô(?:ng|[cimnpt])?|ơ[imnpt]?|u(?:ng|[cimnpt])?)';
 const SYLLABLE=new RegExp('^'+ONSET+RHYME+'$','u'), TONE=/[\u0300\u0301\u0303\u0309\u0323]/g;
 function syllable(w){const d=w.toLowerCase().normalize('NFD');return (d.match(TONE)||[]).length<=1&&SYLLABLE.test(d.replace(TONE,'').normalize('NFC'));}
 function split(w){
  if(syllable(w))return w;
  for(let i=1;i<w.length;i++){if(!/[\u1EA0-\u1EF9]/.test(w[i-1])||!syllable(w.slice(0,i)))continue;const rest=split(w.slice(i));if(syllable(rest.split(' ')[0]))return w.slice(0,i)+' '+rest;}
  return w;
 }
 const spacing=s=>s.replace(/[\p{Script=Latin}]+/gu,split).replace(/\s+([”’,.;!?)])/g,'$1').replace(/[ \t\u00a0]+/g,' ').trim();

 const flat=s=>String(s||'').normalize('NFKC').replace(/[～〜~\s…]/g,'');
 const variants=p=>String(p||'').normalize('NFKC').replace(/\([^()]*\)/g,'').split(/[\/、,・|]/).map(flat).filter(Boolean);
 function parts(line){return line.split(/\s*[+＋]\s*/).map(x=>x.trim());}
 function choices(s){const out=[];let depth=0,cur='';for(const c of s){if('(（【['.includes(c))depth++;if(')）】]'.includes(c))depth--;if(!depth&&(c==='/'||c==='／')){out.push(cur.trim());cur='';}else cur+=c;}out.push(cur.trim());return out.filter(Boolean);}
 function isItem(s){
  if(!s||s.length>40||/[。.!?？！:：;“”]/.test(s))return false;
  if(JP_ITEM.test(s))return true;if(!SLOT.test(s))return false;
  return !/[\p{Script=Latin}]{2,}/u.test(s.replace(/[(（【\[][^)）】\]]*[)）】\]]/g,'').replace(WORDS,''));
 }
 function isFormula(line){if(/^[+＋]$/.test(line))return true;if(/[+＋]/.test(line)){const p=parts(line);return p.every((x,i)=>x?isItem(x):i===0)&&p.length>1;}return isItem(line);}
 const isExample=s=>{const n=(s.match(JP_ALL)||[]).length;return n>=4&&n/s.replace(/[\s\d\p{P}\p{S}]/gu,'').length>=.6&&(/[。？！?!]/.test(s)||n>10);};
 const mostlyJp=s=>{const n=(s.match(JP_ALL)||[]).length;return n>0&&n/(s.replace(/[\s\d\p{P}\p{S}]/gu,'').length||1)>=.6;};

 // Một chuỗi dòng rời → các công thức dạng [cột 1] ＋ [cột 2] …; mỗi cột là danh sách lựa chọn.
 function formulas(lines,pattern){
  // open: dấu ＋ nằm trước hoặc giữa chồng lựa chọn (PDF căn giữa), nên các dòng V/N/A sau đó vẫn thuộc cột trái.
  const names=variants(pattern),out=[];let left=[],cols=null,open=false;
  const flush=()=>{
   if(cols){
    const joint=flat(cols[0]?.join('')||''),tails=joint?names.filter(n=>n.startsWith(joint)&&n.length>joint.length).map(n=>n.slice(joint.length)):[];
    // "Vる, Vない, する, した ＋ことに" với mẫu ことにする/ことにした: する, した thuộc phần sau.
    if(cols.length===1&&tails.length){const moved=left.filter(x=>tails.includes(flat(x)));if(moved.length&&moved.length<left.length){left=left.filter(x=>!moved.includes(x));cols.push(moved);cols.joined=true;}}
    out.push({cols:[left,...cols.filter(c=>c.length)],joined:!!cols.joined});
   }else if(left.length)out.push({cols:[left],joined:false});
   left=[];cols=null;open=false;
  };
  for(const line of lines){
   if(/[+＋]/.test(line)){
    const p=parts(line),more=p.slice(1).filter(Boolean).map(choices);
    if(p[0]){const pending=!cols&&left.length&&left.every(x=>SLOT.test(x))?left:null;if(!pending)flush();left=[...(pending||[]),...choices(p[0])];cols=more;if(pending)open=true;else if(more.length)flush();}
    else if(cols)cols.push(...more);else{open=!left.length;cols=more;}
    continue;
   }
   const slot=SLOT.test(line),items=choices(line);
   if(!cols){if(!slot&&left.some(x=>SLOT.test(x))&&names.includes(flat(line)))cols=[items];else left.push(...items);continue;}
   if(!cols.length&&(!slot||left.length)){cols.push(items);continue;}
   if(slot){if(left.length&&!open)flush();left.push(...items);continue;}
   if(cols.joined)cols.at(-1).push(...items);else{cols.push(items);cols.joined=true;}
  }
  flush();
  const merged=[],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const f of out){const p=merged.at(-1);
   if(p&&p.cols.length>1&&p.cols.length===f.cols.length&&same(p.cols.slice(1),f.cols.slice(1)))p.cols[0].push(...f.cols[0]);
   else if(p&&p.cols.length===2&&f.cols.length===2&&same(p.cols[0],f.cols[0]))p.cols[1].push(...f.cols[1]);
   else merged.push(f);
  }return merged;
 }

 function parse(context,pattern){
  const names=variants(pattern),blocks=[];let last=null,run=[],rawLength=0,pageStart=true;
  const push=b=>{blocks.push(b);last=b;};
  const endRun=()=>{
   if(!run.length)return;const lines=run;run=[];
   if(lines.some(x=>/[+＋]/.test(x)||SLOT.test(x))){for(const f of formulas(lines,pattern))push({type:'formula',...f});return;}
   for(const x of lines){if(last?.type==='text'&&last.open){last.text+=' '+x;}else push({type:'text',text:x,open:false});}
  };
  for(let raw of String(context||'').normalize('NFC').replace(/\r\n?/g,'\n').split('\n')){
   raw=raw.replace(/^\s*\[(?:trang|page)\s*\d+\]\s*/i,()=>{endRun();last=null;pageStart=true;return '';});
   let line=spacing(raw);if(!line)continue;
   if(/^\d{1,3}$/.test(line))continue;               // số trang của slide
   if(names.length&&variants(line).length&&variants(line).every(x=>names.includes(x))&&/^[～〜~]/.test(line)&&pageStart)continue; // tiêu đề lặp lại
   if(pageStart&&/^[～〜~]/.test(line)&&HAS_JP.test(line)&&line.length<=40&&!/[+＋。]/.test(line)){endRun();push({type:'title',text:line});last=null;pageStart=false;continue;}
   pageStart=false;
   const label=line.replace(BULLET,'').match(LABEL);
   if(label){endRun();push({type:'label',text:label[1]});last=null;line=line.replace(BULLET,'').slice(label[0].length).trim();rawLength=0;if(!line)continue;}
   const mark=line.match(BULLET),bare=mark?line.slice(mark[0].length):line;if(!bare)continue;
   if(!mark&&!run.length&&last?.type==='example'&&!last.vi&&!/[。？！?!」』]$/.test(last.ja)&&mostlyJp(bare)){last.ja+=bare;rawLength=raw.length;continue;}
   if(isFormula(bare)){run.push(bare);rawLength=raw.length;continue;}
   endRun();
   if(isExample(bare)){push({type:'example',ja:bare,vi:''});rawLength=raw.length;continue;}
   if(mark){push({type:'text',bullet:/[-–—*•]/.test(mark[1])?2:1,text:bare,open:true});rawLength=raw.length;last.open=!/[.!?。”"]$/.test(bare);continue;}
   const vi=bare.replace(/^(?:→|⇒|=>|➔|Dịch\s*[:：])\s*/iu,'');
   if(last?.type==='example'&&(!last.vi||/^\p{Ll}/u.test(vi)||rawLength>=34&&!/[.!?。”"]$/.test(last.vi))){last.vi+=(last.vi?' ':'')+vi;rawLength=raw.length;continue;}
   if(last?.type==='text'&&(/^[\p{Ll}“"(（]/u.test(bare)||/[,–-]$/.test(last.text)||last.open&&rawLength>=34)){last.text+=' '+bare;last.open=!/[.!?。”"]$/.test(bare);rawLength=raw.length;continue;}
   push({type:'text',text:bare,open:!/[.!?。:：”"]$/.test(bare)});rawLength=raw.length;
  }
  endRun();return blocks;
 }

 const column=(items,side)=>`<span class="gv-col ${side}${items.length>1?' many':''}">${items.map(x=>`<span class="gv-item${SLOT.test(x)?' slot':''}">${esc(x)}</span>`).join('')}</span>`;
 const plus='<span class="gv-plus" aria-label="cộng">＋</span>';
 function formulaHtml(f){let html=column(f.cols[0],'left');if(f.cols.length===1)return `<div class="gv-formula" lang="ja">${html}</div>`;
  f.cols.slice(1).forEach((c,i)=>{html+=(f.joined&&i===f.cols.length-2?'':f.cols[0].length||i?plus:'')+column(c,'right');});return `<div class="gv-formula" lang="ja">${html}</div>`;}
 function textHtml(b){const m=b.text.match(/^([^:：]{1,24})\s*[:：]\s+(.+)$/u);const body=m&&HAS_JP.test(m[1])?`<b class="gv-key">${text(m[1])}:</b> ${text(m[2])}`:text(b.text);return b.bullet?`<li class="gv-l${b.bullet}">${body}</li>`:`<p>${body}</p>`;}
 function html(context,pattern){
  const blocks=parse(context,pattern);let out='',list=false,labelled=false;
  const close=()=>{if(list){out+='</ul>';list=false;}};
  for(const b of blocks){
   if(b.type==='text'&&b.bullet){if(!list){out+='<ul class="gv-list">';list=true;}out+=textHtml(b);labelled=false;continue;}
   close();
   if(b.type==='title')out+=`<h4 class="gv-title" lang="ja">${text(b.text)}</h4>`;
   else if(b.type==='label'){out+=`<div class="gv-label">${esc(b.text)}</div>`;labelled=true;continue;}
   else if(b.type==='formula'){if(!labelled&&b.cols.length>1&&!out.endsWith('<!--f-->'))out+='<div class="gv-label">Cấu trúc</div>';out+=formulaHtml(b)+'<!--f-->';}
   else if(b.type==='example')out+=`<div class="gv-example"><div class="jp" lang="ja">${text(b.ja)}</div>${b.vi?`<p>${text(b.vi)}</p>`:''}</div>`;
   else out+=textHtml(b);
   labelled=false;
  }
  close();return out;
 }
 // Nội dung rút từ slide: bày theo mục cố định Ý nghĩa, Cấu trúc, Cách chia, Lưu ý, Ví dụ, Luyện tập.
 const ja=(s,links=true)=>{const t=typeof GrammarLink==='object'&&links?GrammarLink.prose(s,{furigana:true}):esc(s).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>');return t.replace(/\n/g,'<br>');};
 const SIGN={ok:'○',ng:'✕',ex:'例'};
 function noteList(rows){let out='';for(const n of rows)out+=n.sign!==undefined?`<li class="gv-l2 gv-say${n.sign==='ng'?' ng':''}"><span class="gv-sign">${SIGN[n.sign]||''}</span><span class="jp" lang="ja">${ja(n.text)}</span></li>`:`<li class="gv-l${n.level||0}">${text(n.text)}</li>`;return `<ul class="gv-list">${out}</ul>`;}
 const wordList=words=>words?.length?`<ul class="gv-words">${words.map(w=>`<li><b class="jp" lang="ja">${ja(w.ja,false)}</b>${w.han?` <span class="gv-han">${esc(w.han)}</span>`:''} ${esc(w.vi)}</li>`).join('')}</ul>`:'';
 function structureHtml(f){
  if(f.pairs)return `<div class="gv-formula gv-pairs" lang="ja">${f.pairs.map(([a,b])=>`<span class="gv-item slot">${esc(a)}</span>${plus}<span class="gv-item">${esc(b)}</span>`).join('')}</div>`;
  const col=(items,side)=>items.length?`<span class="gv-col ${side}${items.length>1?' many':''}">${items.map(x=>`<span class="gv-item${side==='left'?' slot':''}">${esc(x)}</span>`).join('')}</span>`:'';
  return `<div class="gv-formula" lang="ja">${[col(f.left,'left'),col(f.right,'right'),col(f.tail,'left')].filter(Boolean).join(plus)}</div>`;
 }
 function slideHtml(d){
  // Hai phần: lý thuyết và câu mẫu. Màn hình rộng đặt cạnh nhau, màn hình thường nối tiếp.
  const label=t=>`<div class="gv-label">${t}</div>`;let out='',theory='';
  if(d.meaning.length||d.notes.length)out+=label('Ý nghĩa')+d.meaning.map(m=>`<p class="gv-mean">${text(m.text)}</p>`).join('')+(d.notes.length?noteList(d.notes):'');
  if(d.structure.length)out+=label('Cấu trúc')+d.structure.map(structureHtml).join('');
  if(d.conj.length)out+=label('Cách chia')+`<ul class="gv-conj">${d.conj.map(c=>`<li lang="ja">${c.from?`<span class="jp">${ja(c.from,false)}</span><span class="gv-to" aria-label="thành">→</span>`:''}<b class="jp">${ja(c.to,false)}</b></li>`).join('')}</ul>`;
  if(d.caution.length)out+=label('Lưu ý')+noteList(d.caution);
  theory=out;out='';
  if(d.examples.length)out+=label('Ví dụ')+`<ol class="gv-ex">${d.examples.map(e=>`<li><div class="jp" lang="ja">${ja(e.ja)}</div>${e.vi?`<p>${text(e.vi)}</p>`:''}${wordList(e.words)}</li>`).join('')}</ol>`;
  const total=d.practice.reduce((n,p)=>n+p.items.length,0);
  if(total)out+=`<details class="gv-practice"><summary>Luyện tập · ${total} câu</summary>${d.practice.map(p=>`${p.task?`<p class="gv-task">${text(p.task)}</p>`:''}<ol class="gv-ex">${p.items.map(q=>`<li>${q.q?`<div class="gv-ask${/[\p{Script=Latin}]{2}/u.test(q.q)?'':' jp'}">${ja(q.q)}</div>`:''}${q.options?.length?`<div class="gv-opts jp" lang="ja">${q.options.map((o,i)=>`<span>${i+1}. ${ja(o,false)}</span>`).join('')}</div>`:''}${wordList(q.words)}${q.a?`<details class="gv-answer"><summary>Xem đáp án</summary><div class="jp" lang="ja">${ja(q.a)}</div></details>`:''}</li>`).join('')}</ol>`).join('')}</details>`;
  return [theory,out].filter(Boolean).map(x=>`<div class="gv-part">${x}</div>`).join('');
 }
 const cache=new Map();
 function render(item){
  const context=String(item?.context||'');if(!context.trim())return '<p class="muted">Mẫu này chưa có phần giải thích.</p>';
  const key=item.pattern+'\n'+context;let body=cache.get(key);
  if(body===undefined){try{body=typeof GrammarSlide==='object'&&GrammarSlide.matches(context)?slideHtml(GrammarSlide.parse(context,item.pattern)):html(context,item.pattern);}catch(e){console.error(e);body='';}if(cache.size>2000)cache.clear();cache.set(key,body);}
  else if(typeof GrammarLink==='object')GrammarLink.prose('');
  if(!body)return `<pre>${esc(context)}</pre>`;
  return `<div class="gv${body.startsWith('<div class="gv-part')?' gv-slide':''}">${body}</div><details class="gv-raw"><summary>Văn bản gốc</summary><pre>${esc(context)}</pre></details>`;
 }
 return {render,parse,spacing,html,reset:()=>cache.clear()};
})();
