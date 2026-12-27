'use strict';
// Đọc nội dung kho ngữ pháp được rút từ slide PDF ("[trang 6] …"). Chữ trong PDF mất vị trí: furigana tách thành
// dòng riêng, câu bị ngắt, cột trái và cột phải của công thức nằm rời. Ở đây dựa vào loại trang
// (ý nghĩa, cách chia, 文型, 練習しましょう, まとめ) để ghép lại. Dữ liệu đã lưu không bị sửa.
const GrammarSlide=(()=>{
 const HAN=/[\p{Script=Han}々〆]/u, KANJI_RUN=/[\p{Script=Han}々〆]+/gu, KANA_TOKEN=/^[ぁ-ゖー]{1,14}$/u, JP=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
 const VN=/[ăâđêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i, LATIN=/[\p{Script=Latin}]{2,}/u;
 const NUMBERS='❶❷❸❹❺❻❼❽❾❿',SAME={'➊':'❶','➋':'❷','➌':'❸','➍':'❹','➎':'❺','➏':'❻'};
 const HEADER=/^[-–\s]*(?:KHÓA\b.*|NGỮ PHÁP|PHÂN BIỆT|Chương \d+(?:\.\d+)?|N[345])[-–\s]*$/u;
 const MARK=/^(?:([❖❑❏❒■□◆◇▪▫➢➤►✓✔\uE000-\uF8FF•●])\s*|([vq])\s+(?=[\p{Lu}〜～べ])|([vq])\s*(?=「)|(\*)\s*(?=\S))/u, ARROW=/^\s*(?:→|➞|⇒|➔)\s*/u;
 const TASK=/^(?:Dịch|Hoàn thành|Sắp xếp|Chuyển|Ghép|Sử dụng|Điền|Chọn|Đổi|Nối|Viết|Kết hợp|Dùng ～|Dựa vào)(?=\s)/u;
 const SLOT=/^[(（【\[〜～]*(?:[VNASＶＮＡＳ](?![\p{Ll}\p{Lu}])|普通形|辞書形|疑問詞|Thể (?:thường|từ điển|ngắn|thông thường)|Mệnh đề|Danh từ|Động từ|Tính từ|Số từ|Lượng từ)/u;
 const FORM_WORDS=/[Tt]hể (?:thường|từ điển|ngắn|thông thường|ý chí)|Mệnh đề|[Dd]anh từ|[Đđ]ộng từ|[Tt]ính từ|[Ss]ố từ|[Ll]ượng từ|trợ từ|đuôi|bỏ/gu;
 const flat=s=>String(s||'').normalize('NFKC').replace(/[\s～〜~…・、,.]/g,'');
 const jpOnly=s=>JP.test(s)&&!LATIN.test(s);
 const matches=context=>{const s=String(context||'');return /^\[trang \d+\]/m.test(s)&&/文型|練習しましょう|まとめ/.test(s);};

 // ---- Furigana: bảng cách đọc từng chữ Hán, học từ kho từ vựng của người dùng.
 // Từ có cách đọc không tách được theo từng chữ.
 const IRREGULAR='風邪かぜ 今日きょう 明日あした 昨日きのう 大人おとな 上手じょうず 下手へた 果物くだもの 紅葉もみじ 部屋へや 眼鏡めがね 時計とけい 一人ひとり 二人ふたり 友達ともだち 土産みやげ 息子むすこ 景色けしき 真面目まじめ 田舎いなか 梅雨つゆ 相撲すもう 今朝けさ 今年ことし 素敵すてき 何時いつ 時雨しぐれ 笑顔えがお 為替かわせ 吹雪ふぶき 浴衣ゆかた 足袋たび 八百屋やおや 試合しあい 風呂ふろ 富士山ふじさん 意地悪いじわる 苦労くろう 記憶きおく 天気てんき 子供こども 学校がっこう 電話でんわ 土日どにち 邪魔じゃま 恐怖きょうふ 一部屋ひとへや 明後日あさって 記念日きねんび 山本やまもと 京都きょうと 貴重きちょう 以降いこう 四角しかく 彼女かのじょ 彼氏かれし 佐藤さとう 鈴木すずき 山田やまだ 田中たなか'.split(' ').map(x=>[x.match(/^[\p{Script=Han}]+/u)[0],x.match(/[ぁ-ゖ]+$/u)[0]]);
 // Cách đọc phổ biến có thể không có trong kho từ vựng.
 const EXTRA='腹なか 腹はら 男おとこ 女おんな 僕ぼく 訳わけ 訳やく 今いま 方かた 方ほう 他ほか 日ひ 人ひと 国くに 町まち 道みち 子こ 本ほん 家いえ 限かぎ 便べん 構かま 友とも 年とし 訪おとず 我われ 飯めし 外ほか 鈴すず 木き 山やま 山ざん 田た 残ざん 練れん 習しゅう 病びょう 気き 登と 津つ 客きゃく 対たい 限げん 今こん 昨さく 店みせ 店てん 前まえ 前ぜん 後ご 後あと 後うし 午ご 部ぶ 屋や 達たち 頼たの 辛から 辞や 似に 出で 出しゅつ 来らい 行い 行こう 見み 聞き 話はなし 話わ 声こえ 音おと 色いろ 間ま 間あいだ 間かん 合あ 会あ 会かい 物もの 物ぶつ 事こと 事じ 者しゃ 者もの 手て 目め 口くち 耳みみ 足あし 体からだ 体たい 顔かお 頭あたま 心こころ 力ちから 力りょく 花はな 雨あめ 雪ゆき 風かぜ 海うみ 川かわ 空そら 朝あさ 昼ひる 夜よる 夜よ 晩ばん 夏なつ 冬ふゆ 春はる 秋あき'.split(' ').map(x=>[[...x][0],x.slice([...x][0].length)]);
 const SOLO=EXTRA.filter(([k,r])=>'腹なか 腹はら 男おとこ 女おんな 僕ぼく 訳わけ 訳やく 今いま 方かた 方ほう 他ほか 日ひ 人ひと 国くに 町まち 道みち 子こ 本ほん 家いえ 年とし 友とも 店みせ 前まえ 後あと 声こえ 音おと 色いろ 間あいだ 物もの 事こと 者もの 手て 目め 口くち 耳みみ 足あし 体からだ 顔かお 頭あたま 心こころ 力ちから 花はな 雨あめ 雪ゆき 風かぜ 海うみ 川かわ 空そら 朝あさ 昼ひる 夜よる 夏なつ 冬ふゆ 春はる 秋あき'.split(' ').includes(k+r));
 const ON=/^[ぁ-ゖ][ゃゅょ]?[いうくきつちっん]?$/u;
 let table=new Map(),whole=new Map(),lexicon=new Map(),okuri=new Map(),stamp=null;
 const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const VOICED='がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ',PLAIN='かきくけこさしすせそたちつてとはひふへほはひふへほ',plain1=r=>{const i=VOICED.indexOf(r[0]);return (i<0?r[0]:PLAIN[i])+r.slice(1);};
 function addReading(k,r){if(!r||r.length>5||/^[ゃゅょっーん]/.test(r))return;if(!table.has(k))table.set(k,new Set());table.get(k).add(r);}
 // 0: đúng cách đọc đã biết (kể cả biến âm khi ghép: ご → ごう, がっ); 2: chữ chưa có trong bảng; 5: chữ có trong bảng nhưng cách đọc khác.
 function costOf(k,r,joined){
  const set=table.get(k);if(!set)return 2;if(set.has(r))return 0;const same=(a,b)=>a===b||a.endsWith('っ')&&a.length===b.length&&a.slice(0,-1)===b.slice(0,-1)&&/[つちくき]$/.test(b);
  for(const x of set)if(same(r,x))return 0;for(const x of set)if(same(plain1(r),plain1(x)))return joined?0:3;return 5;
 }
 // Chia cách đọc của một cụm Kanji cho từng chữ với chi phí nhỏ nhất.
 function divide(run,r,joined=false){
  const cs=[...run],most=cs.length>1?3:5,memo=new Map();
  const go=(i,p)=>{if(i===cs.length)return p===r.length?{cost:0,parts:[]}:null;const key=i*99+p;if(memo.has(key))return memo.get(key);let best=null;
   for(let n=1;n<=5&&p+n<=r.length;n++){const x=r.slice(p,p+n);if(/^[ゃゅょっーん]/.test(x)||/^[ゃゅょん]/.test(r[p+n]||''))continue;const c=costOf(cs[i],x,joined||i>0);if(c>0&&(n>most||c===5&&n<2))continue;const rest=go(i+1,p+n);if(rest&&(!best||rest.cost+c<best.cost))best={cost:rest.cost+c,parts:[[cs[i],x,c],...rest.parts]};}
   memo.set(key,best);return best;};
  return go(0,0);
 }
 let pending=null;
 // Ghi nhận kho từ; chỉ dựng bảng khi mở mẫu đầu tiên. Trả về true khi kho từ đã đổi.
 const use=vocab=>pending!==vocab&&(pending=vocab,true);
 function learn(vocab){
  if(stamp===vocab)return false;stamp=vocab;table=new Map();whole=new Map(IRREGULAR.map(([w,r])=>[w,new Set([r])]));const jobs=[];lexicon=new Map();okuri=new Map();for(const [k,r] of EXTRA)addReading(k,r);for(const [k,r] of SOLO)noteTail(k,r,'');noteTail('辛','から','い');noteTail('辛','つら','い');
  for(const v of vocab||[]){const stem=stemOf(String(v?.headword||''));if(stem&&v.meaning){if(!lexicon.has(stem))lexicon.set(stem,new Set());for(const p of senses(v.meaning))lexicon.get(stem).add(p);}}
  for(const v of vocab||[])for(const w of new Set([v?.headword,...(Array.isArray(v?.keys)?v.keys:[])])){
   const trim=x=>x.normalize('NFKC').replace(/[\[(「].*?[\])」]/g,''),word=trim(String(w||'')).replace(/\s/g,'');if(!HAN.test(word)||/[一二]人/.test(word))continue;
   for(const r of new Set(hira(trim(String(v.reading||''))).split(/[\s/、,・]+/))){
    if(!/^[ぁ-ゖー]+$/.test(r))continue;const runs=word.match(KANJI_RUN);let shape;try{shape=new RegExp('^'+word.split(/([\p{Script=Han}々〆]+)/u).map(x=>!x?'':HAN.test(x)?'(.+?)':hira(x).replace(/[^ぁ-ゖー]/g,'.?')).join('')+'$','u');}catch{continue;}
    const m=r.match(shape);if(!m)continue;
    const tail=word.match(/^([\p{Script=Han}々〆])([ぁ-ゖ]?)/u);const stem=word.match(/^[\p{Script=Han}々〆]([ぁ-ゖ]?)ます/u);if(stem)noteTail(tail[1],m[1],stem[1]?STEM[stem[1]]||stem[1]:'る');if(tail&&(tail[2]||[...word].length===1))noteTail(tail[1],m[1],tail[2]);
    runs.forEach((run,i)=>{if([...run].length===1)addReading(run,m[i+1]);else{jobs.push([run,m[i+1]]);if(!whole.has(run))whole.set(run,new Set());whole.get(run).add(m[i+1]);}});
   }
  }
  // Âm Hán Nhật chỉ có vài dạng (り, よう, がく…), nên từ như 利用 りよう chỉ có một cách chia hợp lệ.
  const splits=(cs,r)=>{const out=[],go=(i,p,acc)=>{if(out.length>1)return;if(i===cs.length){if(p===r.length)out.push(acc);return;}for(let n=1;n<=5&&p+n<=r.length;n++){const x=r.slice(p,p+n);if(/^[ゃゅょっーん]/.test(x)||/^[ゃゅょん]/.test(r[p+n]||''))continue;if(costOf(cs[i],x,i>0)&&!ON.test(x))continue;go(i+1,p+n,[...acc,[cs[i],x]]);}};go(0,0,[]);return out;};
  for(let round=0;round<4;round++)for(const [run,r] of jobs){const d=divide(run,r);if(d&&(!d.cost||round>2&&d.cost<=5&&d.parts.filter(x=>x[2]).length===1)){for(const [k,x] of d.parts)addReading(k,x);continue;}if(round){const all=splits([...run],r);if(all.length===1)for(const [k,x] of all[0])addReading(k,x);}}
  return true;
 }
 // Cách đọc của chữ đứng một mình (家 いえ) và của chữ có đuôi kana (行く い): đuôi nào đi với cách đọc nào.
 const FAMILY={く:'かきくけこい',ぐ:'がぎぐげごい',す:'さしすせそ',つ:'たちつてとっ',ぬ:'なにぬねのん',ぶ:'ばびぶべぼん',む:'まみむめもん',る:'らりるれろったてなまよさ',う:'わいうえおっ',い:'いくかけさそす'},PARTICLE=/^(?:$|[^ぁ-ゖ]|[はがをにでとのもへやかよねだなじずしすさせま])/u;
 const STEM={き:'く',ぎ:'ぐ',し:'す',ち:'つ',に:'ぬ',び:'ぶ',み:'む',り:'る',い:'う'};
 function noteTail(k,r,next){if(!okuri.has(k))okuri.set(k,new Map());const m=okuri.get(k);if(!m.has(r))m.set(r,'');m.set(r,m.get(r)+(next?next+(FAMILY[next]||''):'-'));}
 const NUMERAL={一:'いち いっ ひと',二:'に ふた ふつ',三:'さん み みっ',四:'し よん よ よっ',五:'ご いつ',六:'ろく ろっ む むっ',七:'しち なな',八:'はち はっ や やっ',九:'きゅう く ここの',十:'じゅう じゅっ じっ とお'};
 function fitsTail(k,r,next){
  if(NUMERAL[k])return NUMERAL[k].split(' ').includes(r);
  const m=okuri.get(k);if(!m)return true;if(next&&(m.get(r)||'').includes(next))return true;
  const kun=(m.get(r)||'-')!=='-';
  if(/[しすさせじず]/.test(next))return true;   // 対して, 感じる
  if(!PARTICLE.test(next))return kun||![...m.values()].some(x=>x.includes(next));
  const solo=[...m].filter(([,x])=>x.includes('-')).map(([x])=>x);return solo.length?solo.includes(r):!m.has(r);
 }
 // Gắn các mảnh furigana của một trang vào đúng chữ Kanji. Chỉ dùng mảnh có trong slide, không tự đoán cách đọc.
 function furigana(texts,pieces){
  const spots=[];let total=0;texts.forEach((t,ti)=>{for(const m of t.matchAll(KANJI_RUN))spots.push({ti,at:m.index,run:m[0],cs:[...m[0]],done:[],pos:total+m.index,next:t[m.index+m[0].length]||''});total+=t.length;});
  // Nhiều chỗ cùng khớp thì chọn chỗ có thứ tự gần với thứ tự mảnh trong slide.
  const free=pieces.map((r,i)=>({r,used:false,pos:i/Math.max(1,pieces.length)})),pairs=new Map(),runs=new Map(),fits=(s,r)=>s.cs.length>1||fitsTail(s.run,r,s.next),note=(s,a,b,r)=>{s.done.push({a,b,r});pairs.set(s.cs.slice(a,b).join(''),r);
   if(b-a===s.cs.length)for(const x of spots)if(x!==s&&x.run===s.run&&!x.done.length&&fits(x,r)){x.done.push({a,b,r});const twin=free.find(p=>!p.used&&p.r===r);if(twin)twin.used=true;}};
  const place=(p,limit)=>{
   let best=null;for(const s of spots)for(let a=0;a<s.cs.length;a++)for(let b=a+1;b<=s.cs.length;b++){
    if(s.done.some(d=>a<d.b&&b>d.a))continue;
    // 行く: chữ có đuôi kana chỉ nhận cách đọc đã gặp ở dạng có đuôi, không nhận こう.
    if(!fits(s,p.r))continue;
    const sub=s.cs.slice(a,b).join(''),full=whole.get(sub)?.has(p.r),cost=full?0:divide(sub,p.r,a>0)?.cost;if(cost===undefined||cost>limit*(b-a)||cost>0&&b-a<s.cs.length&&p.r.length>3||limit>3&&(b-a<s.cs.length||b-a<2))continue;
    const score=(b-a)*4+(b-a===s.cs.length?2:0)+(full?4:0)-cost*1.5-Math.abs(p.pos-s.pos/Math.max(1,total));if(!best||score>best.score)best={s,a,b,score};
   }
   if(best){p.used=true;note(best.s,best.a,best.b,p.r);}
  };
  const longest=()=>free.filter(p=>!p.used).sort((a,b)=>b.r.length-a.r.length);
  // Từ có cách đọc riêng nhưng slide tách thành nhiều mảnh: 風邪 = か + ぜ.
  for(const s of spots)for(const r of whole.get(s.run)||[]){
   if(s.done.length||free.some(p=>!p.used&&p.r===r))continue;const take=(rest,used)=>{if(!rest)return used;for(const p of free)if(!p.used&&!used.includes(p)&&rest.startsWith(p.r)){const x=take(rest.slice(p.r.length),[...used,p]);if(x)return x;}return null;};
   const got=take(r,[]);if(got){got.forEach(p=>p.used=true);note(s,0,s.cs.length,r);}
  }
  // Kho từ ít thì bảng cách đọc còn thiếu nhiều: chỉ gắn khi chắc chắn.
  for(const limit of table.size>400?[0,2,3,4]:[0])for(const p of longest())if(!limit||p.r.length>1)place(p,limit);
  // Cùng chữ trong cùng trang (ví dụ câu và phần từ vựng) dùng chung cách đọc.
  for(const s of spots)if(s.done.length)runs.set(s.run,(runs.get(s.run)||[]).length>=s.done.length?runs.get(s.run):s.done);
  for(const s of spots)if(!s.done.length){const d=runs.has(s.run)?[...runs.get(s.run)]:pairs.has(s.run)?[{a:0,b:s.cs.length,r:pairs.get(s.run)}]:null;if(d&&fits(s,d[0].r))s.done=d;}
  // Từ ghép mới gắn được một chữ với đúng một kana thì dễ sai: bỏ.
  for(const s of spots)if(s.done.reduce((n,d)=>n+d.b-d.a,0)<s.cs.length)s.done=s.done.filter(d=>d.r.length>1);
  const out=texts.map((t,ti)=>{let r='',pos=0;for(const s of spots.filter(x=>x.ti===ti)){r+=t.slice(pos,s.at);let i=0;for(const d of s.done.sort((a,b)=>a.a-b.a)){r+=s.cs.slice(i,d.a).join('')+'['+s.cs.slice(d.a,d.b).join('')+'|'+d.r+']';i=d.b;}r+=s.cs.slice(i).join('');pos=s.at+s.run.length;}return r+t.slice(pos);});
  return {texts:out,left:free.filter(p=>!p.used).map(p=>p.r)};
 }

 // ---- Đọc từng dòng.
 function word(line){
  let m=line.match(/^([^\s:：(（]*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々][^:：(（\-–]*?)\s*[-–]?\s*[(（]\s*([\p{Lu}\s/,.-]+)[)）]\s*[-–]?\s*[:：]?\s*(.*)$/u);
  if(m&&(m[3]&&/\p{Script=Latin}/u.test(m[3])))return {ja:m[1].trim(),han:m[2].trim(),vi:m[3].trim()};
  m=line.match(/^([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々・～〜]{1,16})\s*[-–]?\s*[:：]\s*(\p{Script=Latin}.*)$/u);if(m&&m[1]!=='A'&&m[1]!=='B')return {ja:m[1],han:'',vi:m[2].trim()};
  m=line.match(/^([\p{Script=Han}\p{Script=Katakana}ー]+)\s*[(（]([\p{L}\s]+)(?:[)）]\s*[:：]|[:：])\s*(\p{Script=Latin}.*)$/u);if(m)return {ja:m[1],han:m[2].trim(),vi:m[3].trim()};
  m=line.match(/^(\p{Script=Latin}[^:：→]{1,40}?)\s*[-–:：]\s*([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]{1,14})\s*[(（]\s*([\p{Lu}\s/,.-]+)[)）]\s*$/u);if(m)return {ja:m[2],han:m[3].trim(),vi:m[1].trim()};
  return null;
 }
 const names=p=>String(p||'').normalize('NFKC').replace(/[①-⑳]|\d+$/g,'').split(/[\/、,・|]/).flatMap(x=>[x.replace(/\([^()]*\)/g,''),x.replace(/\(([^()]*)\)/g,(_,y)=>JP.test(y)?y:'')]).map(flat).filter((x,i,a)=>x&&a.indexOf(x)===i);
 const VOWEL=/[\p{Script=Latin}]{2,}/u;
 // Câu Nhật có thể lẫn chữ La-tinh (SNS, YouTube); câu Việt luôn có dấu hoặc phần lớn là chữ La-tinh.
 function vietnamese(s){const t=s.replace(FORM_WORDS,'');return VN.test(t)||VOWEL.test(t)&&(t.match(/\p{Script=Latin}/gu)||[]).length>=(t.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu)||[]).length;}
 function formulaLine(line,parts){
  const raw=line.trim();
  line=line.replace(/[、,]?\s*(?:[〜～]+。?|…|\.{3})$/,'');if(/[。？?！!「」“”:：]/.test(SLOT.test(line)&&/[+＋]/.test(line)?line.replace(/[?？]$/,''):line)||line.length>64||vietnamese(line))return false;const s=line.trim();
  if(/[+＋]/.test(s)||SLOT.test(s))return true;
  if(/^[ぁ-ゖ][ぁ-ゖ\p{Script=Han}]{0,8}[〜～]$/u.test(raw)||/^[ぁ-ゖ][ぁ-ゖ\p{Script=Han}]{0,8}N2?$/u.test(raw))return true;
  const f=flat(s.replace(/[(（][^()（）]*[)）]/g,''));if(f.length<2)return false;
  return /^[ぁ-ゖ/]/.test(f)?f.split('/').some(x=>x.length>1&&parts.some(p=>p.includes(x)||x.length>3&&x.includes(p))):parts.some(p=>p===f||p.length>f.length&&p.endsWith(f)&&f.length>3||p.length>1&&f.startsWith(p)&&f.length-p.length<3);
 }

 // Tách context thành các trang đã làm sạch: bỏ đầu trang lặp lại và số trang, nối dấu đầu dòng đứng riêng.
 function pages(context){
  const spacing=typeof GrammarView==='object'&&GrammarView.spacing||(x=>x);
  return String(context).normalize('NFC').replace(/([^\p{Script=Latin}\s])v(?=\p{Lu}\p{Ll})|^v(?=\p{Lu}\p{Ll})/gmu,'$1\nv ').replace(/[ⅤＶ]/g,'V').replace(/Ａ/g,'A').replace(/Ｎ/g,'N').replace(/\r\n?/g,'\n').split(/^\[trang \d+\]\s*/m).filter(x=>x.trim()).map(raw=>{
   const page={type:'',lines:[],pieces:[],summary:/まとめ/.test(raw)};page.type=/練習しましょう|★/.test(raw)?'practice':/^\s*文型\s*$/m.test(raw)?'example':page.summary?'summary':'note';
   let glue='';for(let line of raw.split('\n')){
    line=line.replace(/[➊-➏]/gu,c=>SAME[c]||c).replace(/\u00a0/g,' ').trim();if(!line||HEADER.test(line)||/^(?:文型|まとめ[！!]?|練習しましょう)$/.test(line))continue;
    if(/^[0-9０-９]{1,2}$/.test(line)&&!/★/.test(raw))continue;
    if(/^[❖❑❏❒■□◆◇▪▫➢➤►✓✔\uE000-\uF8FF•●✕✖〇○❶-❿]$/u.test(line)){glue=line;continue;}
    line=vietnamese(line)?tidy(spacing(line)):line.replace(/\s+/g,' ');page.lines.push((NUMBERS.includes(glue)&&ARROW.test(line)?'':glue)+line);glue='';
   }
   return page;
  });
 }
 // PDF dính chữ Nhật và số vào chữ Việt: "ところđược", "từ1".
 const tidy=s=>s.replace(/([\p{Script=Han}ぁ-ゖァ-ヶー])(?=\p{Ll})/gu,'$1 ').replace(/(\p{L}\p{Ll})(?=\d|(?:NP|[VNA][12]?)(?![\p{L}\d]))/gu,'$1 ').replace(/(\p{Ll})(?=[ぁ-ゖァ-ヶ\p{Script=Han}])/gu,'$1 ').replace(/,(?=\p{L})/gu,', ').replace(/→(?=\p{L})/gu,'→ ').replace(/\s*([「」])\s*/gu,'$1').replace(/\s+/g,' ').trim();
 const joinJa=(a,b)=>a+(/[\p{Script=Latin}\d]$/u.test(a)&&/^[\p{Script=Latin}\d]/u.test(b)?' ':'')+b;
 const isPiece=(line,parts)=>line.split(/\s+/).every(x=>KANA_TOKEN.test(x))&&!formulaLine(line,parts);

 // Lấy từ vựng và furigana ra khỏi trang; phần còn lại là câu và lời giải thích.
 function sift(page,parts){
  const rest=[],words=[],pieces=[];let last=null;
  for(const line of page.lines){
   if(/^[1-4１-４]$/.test(rest.at(-1)||'')){rest.push(line);continue;}   // phương án của bài ★
   if(KANA_TOKEN.test(line)&&/^\s*(?:→|➞|⇒|➔)\s*$/u.test(rest.at(-1)||'')){rest.push(line);continue;}   // kết quả viết bằng kana
   if(isPiece(line,parts)){pieces.push(...line.split(/\s+/));continue;}
   const w=!NUMBERS.includes(line[0])&&!ARROW.test(line)&&word(line);if(w){words.push(w);last=w;continue;}
   if(last&&vietnamese(line)&&/^[\p{Ll}(]/u.test(line)&&(/[,;(]$/.test(last.vi)||line[0]==='('||last.vi.length>38&&!TASK.test(line))){last.vi+=' '+line;continue;}
   last=null;rest.push(line);
  }
  return {rest,words,pieces};
 }
 // Gắn furigana cho các câu và từ của một trang.
 function dress(page,texts,words,pieces){const r=furigana([...texts,...words.map(w=>w.ja)],pieces).texts;words.forEach((w,i)=>{w.ja=r[texts.length+i];});return r.slice(0,texts.length);}

 function examples(page,parts){
  const {rest,words,pieces}=sift(page,parts),out=[];
  for(let line of rest){
   const n=NUMBERS.indexOf(line[0]);if(n>=0){out.push({n:n+1,ja:line.slice(1).trim(),vi:''});continue;}
   const cur=out.at(-1);if(vietnamese(line)){if(cur)cur.vi+=(cur.vi?' ':'')+line;continue;}
   if(!JP.test(line)){if(cur&&/^[\d\p{P}]/u.test(line))cur.ja=joinJa(cur.ja,line);continue;}
   if(!cur){out.push({n:0,ja:line,vi:''});continue;}
   cur.ja=!cur.ja?line:/^[ＡＢＣA-C]\s*[：:]/.test(line)?cur.ja+'\n'+line:joinJa(cur.ja,line);
  }
  const list=byNumber(out.filter(x=>x.ja));dress(page,list.map(x=>x.ja),words,pieces).forEach((t,i)=>{list[i].ja=t;});attach(list,words);return {list,words};
 }
 // Thứ tự dòng trong PDF có thể là ❷ ❶ ❸; số lặp lại nghĩa là sang nhóm mới.
 function byNumber(list){const groups=[[]];for(const x of list){if(x.n&&groups.at(-1).some(y=>y.n===x.n))groups.push([]);groups.at(-1).push(x);}return groups.flatMap(g=>g.map((x,i)=>[x.n||99,i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]));}
 const bare=s=>String(s).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 // Từ vựng đi kèm câu có chứa nó (so cả dạng đã chia: 困る ↔ 困らない).
 function attach(list,words){
  for(const x of list)x.words??=[];
  for(const w of words){const b=bare(w.ja).replace(/[～〜\s]/g,''),stem=HAN.test(b)?b.replace(/[ぁ-ゖ]+$/u,''):b;const hit=list.find(x=>bare(x.ja).includes(b))||stem&&list.find(x=>bare(x.ja).includes(stem))||list.at(-1);if(hit&&!hit.words.some(y=>bare(y.ja)===bare(w.ja)))hit.words.push(w);}
 }

 function practice(page,parts){
  const {rest,words,pieces}=sift(page,parts),quiz=[],answers=[];let task='',loose=[],cur=null;const sort=rest.some(x=>/★/.test(x));
  if(sort){
   const lead=[],q=[],opts=[];let mode='lead';
   for(const line of rest){if(TASK.test(line)){task=line;continue;}if(line==='★')continue;if(ARROW.test(line)){mode='lead';const t=line.replace(ARROW,'').trim();if(t&&!/^\d+$/.test(t))lead.push(t);continue;}if(mode==='opt'&&opts.length===4&&opts[3])mode='lead';const d=line.match(/^([1-4１-４])(?:\s+(.+))?$/);
    if(d){mode='opt';opts.push(d[2]||'');continue;}if(NUMBERS.includes(line[0])){mode='q';q.push(line.slice(1).trim());continue;}
    if(mode==='opt'){opts[opts.length-1]=(opts.at(-1)+line).trim();continue;}(mode==='q'?q:lead).push(line);}
   const t=dress(page,[q.join(''),lead.join('')],words,pieces);return [{task:clean(task),items:[{q:(t[0].match(/[＿_]{2,}/g)||[]).length===1?t[0].replace(/[＿_]{2,}/,' ＿＿ ＿＿ ＿＿ ＿＿ '):t[0],options:opts.filter(Boolean),a:t[1],words}]}];
  }
  const done=x=>/[。？！?!]$/.test(x);
  const gap=/^Hoàn thành/.test(rest.find(x=>TASK.test(x))||'')&&!rest.some(x=>ARROW.test(x));
  for(let line of rest){
   if(TASK.test(line)){task=line;cur=null;continue;}
   const n=NUMBERS.indexOf(line[0]);if(n>=0){cur={n:n+1,q:line.slice(1).trim(),fresh:true};quiz.push(cur);continue;}
   if(ARROW.test(line)){cur={a:line.replace(ARROW,'').trim()};answers.push(cur);continue;}
   const vi=vietnamese(line);
   if(/^Điền/.test(task)&&KANA_TOKEN.test(line)){answers.push({a:line});continue;}
   if(gap&&/^[BＢ]\s*[：:]$/.test(line)){if(cur)cur.open=cur.fresh=true;continue;}
   if(gap&&(vi||/^[＊*]/.test(line))){if(vi&&task)task+='. '+line.replace(/^[＊*]\s*|[＊*]$/g,'');continue;}
   if(gap){if(cur&&!cur.open&&!/[、,]$/.test(cur.q)&&!/[。？！]$/.test(cur.q)){cur.q=joinJa(cur.q,line);continue;}const last=loose.at(-1);if(last&&!/[。？！?!]$/.test(last.t))last.t=joinJa(last.t,line);else{loose.push({t:line,of:cur?.fresh&&(cur.open||!done(cur.q))?cur:null});if(cur)cur.fresh=false;}continue;}
   if(vi){const target=cur&&cur.q!==undefined?cur:quiz.at(-1);if(target)target.q+=(/^[A-C]\s*[：:]/.test(line)?'\n':' ')+line;else if(task)task+=' '+line;continue;}
   if(cur&&cur.a!==undefined)cur.a=cur.a&&/^[ＡＢＣA-C]\s*[：:]/.test(line)?cur.a+'\n'+line:cur.a?joinJa(cur.a,line):line;else if(cur)cur.q=cur.q?joinJa(cur.q,line):line;else if(answers.length)answers.at(-1).a=joinJa(answers.at(-1).a,line);
  }
  quiz.sort((a,b)=>a.n-b.n);
  if(gap){for(const q of quiz)if(done(q.q)&&!q.open){const at=q.q.lastIndexOf('、',q.q.length-2);if(at>0){q.a=q.q.slice(at+1);q.q=q.q.slice(0,at+1);}else{const p=parts.find(x=>q.q.includes(x));const i=p?q.q.indexOf(p)+p.length:-1;if(i>0&&i<q.q.length-1){q.a=q.q.slice(i);q.q=q.q.slice(0,i)+'…';}}}
   const used=new Set();for(const q of quiz)if(q.a===undefined){const own=loose.find(x=>x.of===q);if(own){q.a=own.t;used.add(own);}}const free=loose.filter(x=>!used.has(x));for(const q of quiz)if(q.a===undefined)q.a=free.shift()?.t||'';for(const q of quiz)if(q.open&&q.a)q.a='B：'+q.a;}
  const paired=gap||quiz.length===answers.length,items=paired?quiz.map((q,i)=>({q:q.q,a:gap?q.a:answers[i].a})):[...quiz.map(q=>({q:q.q,a:''})),...answers.map(a=>({q:'',a:a.a}))];
  for(const x of items)x.q=x.q.replace(/[(（]\s*[)）]/g,'（　　）');
  if(paired&&!gap)match(items,words);
  const flatTexts=items.flatMap(x=>[x.q,x.a]),t=dress(page,flatTexts,words,pieces);items.forEach((x,i)=>{x.q=t[2*i];x.a=t[2*i+1];});attach(items.map(x=>Object.defineProperty(x,'ja',{get(){return this.q+this.a;},enumerable:false})),words);
  return items.length?[{task:clean(task),items}]:[];
 }
 // Trong PDF, đáp án có khi nằm ngược thứ tự với câu hỏi. So nghĩa các từ trong câu Nhật với câu Việt
 // (theo kho từ vựng và phần từ mới của trang), hoặc so chữ nếu đề bằng tiếng Nhật, rồi chọn cách ghép khớp nhất.
 const low=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),stemOf=w=>{const b=bare(w).normalize('NFKC').replace(/[\s〜～~]/g,'');return HAN.test(b)?b.replace(/[ぁ-ゖ]+$/u,''):b.length>2?b:'';},senses=s=>String(s).split(/[,;\/()（）、・\n]|\s-\s/).map(low).filter(x=>x.length>1);
 function closeness(q,a,words){
  let n=0;if(!vietnamese(q)){for(const b of new Set(Array.from({length:Math.max(0,q.length-1)},(_,i)=>q.slice(i,i+2))))if(a.includes(b))n++;return n;}
  const t=' '+low(q)+' ',longest=ps=>Math.max(0,...[...ps].filter(p=>t.includes(' '+p+' ')).map(p=>p.split(' ').length));
  for(const [stem,ps] of lexicon)if(a.includes(stem))n+=longest(ps)*(stem.length>1?1.5:1);
  for(const w of words){const stem=stemOf(w.ja);if(stem&&a.includes(stem))n+=2*longest(senses(w.vi));}
  for(const m of q.match(/\d+/g)||[])if(a.normalize('NFKC').includes(m))n+=2;return n;
 }
 function match(items,words){
  if(items.length<2||items.length>4)return;const score=items.map(x=>items.map(y=>closeness(x.q,y.a,words)));let best=null;
  const go=(i,used,sum)=>{if(i===items.length){if(!best||sum>best.sum)best={sum,used:[...used]};return;}for(let j=0;j<items.length;j++)if(!used.includes(j))go(i+1,[...used,j],sum+score[i][j]);};
  go(0,[],0);const straight=items.reduce((n,_,i)=>n+score[i][i],0);if(best.sum>straight){const a=items.map(x=>x.a);items.forEach((x,i)=>{x.a=a[best.used[i]];});}
 }
 const clean=s=>s.replace(/\s+/g,' ').replace(/[.:\s]+$/,'');

 // Trang ý nghĩa: "Ý nghĩa: …", gạch đầu dòng, công thức, lưu ý.
 function notes(page,parts,doc){
  if(page.lines.every(x=>/^[〜～\d]/.test(x)||parts.includes(flat(x))||isPiece(x,parts)))return;
  const {rest,words,pieces}=sift(page,parts),caution=rest.some(x=>/^Lưu ý/.test(x)),formula=[],conj={from:[],to:[]},loose=[];let cur=null,open=false,arrow=false;
  const hasArrow=rest.some((x,i)=>ARROW.test(x)&&!vietnamese(x)&&(jp1(x.replace(ARROW,''))||jp1(rest[i+1]||''))||!vietnamese(x)&&/[^→\s]\s*→/.test(x));
  const titled=doc.meaning.length||rest.some(x=>MARK.test(x)||/^Ý nghĩa/.test(x));
  const add=(list,item)=>{const key=flat(item.text);if(list.some(x=>flat(x.text)===key))return null;list.push(item);return item;};
  for(let line of rest){
   const label=line.match(/^Ý nghĩa\s*[:：]?\s*(.*)$/u);if(label){cur=label[1]&&!doc.meaning.some(x=>flat(x.text)===flat(label[1]))?{text:label[1]}:{text:label[1],skip:true};if(!cur.skip)doc.meaning.push(cur);arrow=false;continue;}
   if(/^Lưu ý[\s\d]*[:：]?$/.test(line)){cur=null;continue;}
   const sample=line.match(/^例\s*[:：・]?\s*(.+)$/u);if(sample){cur=add(caution?doc.caution:doc.notes,{text:sample[1],sign:'ex',level:2})||{text:line,skip:true};continue;}
   if(hasArrow&&NUMBERS.includes(line[0])&&jp1(line)&&!/[:：]/.test(line))line=line.slice(1).trim();
   const mark=line.match(MARK),n=NUMBERS.indexOf(line[0]);
   if(n>0&&cur&&cur===doc.meaning.at(-1)&&cur.text.startsWith(NUMBERS[n-1])){doc.meaning.push(cur={text:line});continue;}
   if(mark||n>=0){const text=(mark?line.slice(mark[0].length):line).trim();if(!text)continue;const sub=!!mark&&!/^[❖v*]/.test(line);cur=add(sub&&caution?doc.caution:doc.notes,{text,level:n>=0?0:sub&&!caution?2:1})||{text,skip:true};arrow=false;continue;}
   const inline=!vietnamese(line)&&line.match(/^([^→]*[^→\s])\s*→\s*(.*)$/u);if(inline){conj.from.push(inline[1]);cur=null;if(inline[2])conj.to.push(inline[2]);else arrow=true;continue;}
   if(ARROW.test(line)&&cur&&(/[「.]/.test(line)||SLOT.test(line.replace(ARROW,'')))){cur.text+=' → '+line.replace(ARROW,'');continue;}
   if(ARROW.test(line)&&!vietnamese(line)){const t=line.replace(ARROW,'').trim();arrow=true;if(t){conj.to.push(t);arrow=false;}cur=null;continue;}
   const known=doc.formulas[0]?.some(x=>flat(x)===flat(line));
   if(formulaLine(line,parts)&&cur&&/[:：]$/.test(cur.text)&&!known){cur.text+=' '+line;continue;}
   if(formulaLine(line,parts)&&!(hasArrow&&arrow)&&!(hasArrow&&doc.formulas.length&&!known&&!/[+＋]/.test(line)&&HAN.test(line)&&!/^普通形/.test(line))){formula.push(line);cur=null;continue;}
   if(vietnamese(line)||/^[\d(（“"]/.test(line)&&cur&&!jp1(line)){if(cur?.sign===''||cur?.plain&&/^\p{Lu}/u.test(line)&&/[.!?…]$/.test(cur.text))cur=null;if(cur){cur.text+=(/[\p{Script=Han}ぁ-ゖ]$/u.test(cur.text)?'':' ')+line;}else{cur=add(doc.notes,{text:line,level:1})||{text:line,skip:true};cur.plain=true;}continue;}
   if(!JP.test(line))continue;
   if(hasArrow){if(arrow){conj.to.push(line);arrow=false;}else conj.from.push(line);continue;}
   if(!/^(?:[〇○✕✖]|[Xxｘ×]\s)/.test(line)&&(loose.length&&!/[。？！]$/.test(loose.at(-1))||(!cur||/[.。)）:]$/.test(cur.text))&&(/[。？！]$/.test(line)||line.length>16))){if(loose.length&&!/[。？！]$/.test(loose.at(-1)))loose[loose.length-1]=joinJa(loose.at(-1),line);else loose.push(line);cur=null;continue;}
   if(cur&&!/[.。)）]$/.test(cur.text)&&!/^(?:[〇○✕✖]|[Xxｘ×]\s)/.test(line)){cur.text+=(cur.sign===''&&line.length<16?'、':/[ぁ-ゖ\p{Script=Han}]$/u.test(cur.text)&&/\//.test(line)?'/':'')+line;continue;}
   const m=line.match(/^([〇○✕✖]|[Xxｘ×](?=\s))\s*(.*)$/u);cur=add(caution?doc.caution:doc.notes,{text:m?m[2]:line,sign:m?(/[〇○]/.test(m[1])?'ok':'ng'):'',level:2})||{text:line,skip:true};
  }
  if(formula.length)doc.formulas.push(formula);
  const seen=doc.examples.map(x=>flat(bare(x.ja)));for(const x of loose)if(!seen.some(k=>k.includes(flat(x)))&&!doc.practice.some(p=>p.items.some(i=>flat(bare(i.q+i.a)).includes(flat(x)))))add(caution?doc.caution:doc.notes,{text:x,sign:'ex',level:2});
  if(conj.to.length){
   // Từ gốc viết bằng kana (できます, うれしい) trông giống furigana: nhận ra nhờ phần đầu trùng với kết quả.
   const starts=(x,y)=>{for(let n=x.length;n>0;n--)if(y.startsWith(x.slice(0,n))||n>1&&y.includes(x.slice(0,n)))return n;return HAN.test(x[0])&&y.includes(x[0])?1:0;};
   for(const least of [2,1])for(const p of [...pieces])if(p.length>1&&conj.from.length<conj.to.length&&(least>1||/(?:ます|ません|ました|る|い)$/.test(p))&&conj.to.some(t=>starts(p,t)>=least&&!conj.from.some(f=>starts(f,t)>=least)||least<2&&/^しま/.test(p)&&/^(?:す|し)/.test(t))){conj.from.push(p);pieces.splice(pieces.indexOf(p),1);}
   let from=conj.from.filter(x=>!/N2?$/.test(x));if(from.length!==conj.to.length){const cut=from.flatMap(x=>x.split(/[、・]/).map(y=>y.trim()).filter(Boolean));if(cut.length===conj.to.length)from=cut;}
   const t=dress(page,[...from,...conj.to],words,pieces),to=t.slice(from.length),pick=Array(to.length).fill(-1),free=new Set(from.keys());
   const pairs=conj.to.flatMap((y,i)=>from.map((x,j)=>({i,j,n:starts(x,y)}))).filter(x=>x.n).sort((x,y)=>y.n-x.n||Math.abs(x.i-x.j)-Math.abs(y.i-y.j));
   for(const x of pairs)if(pick[x.i]<0&&free.has(x.j)){pick[x.i]=x.j;free.delete(x.j);}
   const rest=pick.flatMap((x,i)=>x<0?[i]:[]);if(rest.length===free.size)rest.forEach((i,k)=>{pick[i]=[...free][k];});
   to.forEach((x,i)=>{if(!doc.conj.some(c=>bare(c.to)===bare(x)))doc.conj.push({from:pick[i]<0?'':t[pick[i]],to:x.replace(/、$/,'')});});
  }
  doc.words.push(...words);
 }
 // ---- Công thức: các dòng V/N/A thuộc cột trái, dòng chứa mẫu thuộc cột phải, "＋N2" ở cuối là cột sau.
 // Vài mẫu có hai cột đan xen, thứ tự chữ trong PDF không đủ để ghép lại nên ghi sẵn.
 // pairs: dòng trái đi với đúng dòng phải tương ứng (Vば ＋ Vるほど).
 const f=(left,right=[],tail=[])=>({left,right,tail}),pairs=(...rows)=>({pairs:rows}),SPECIAL={
  'ば|ほど':[pairs(['Vば','Vるほど'],['Aいければ','Aいほど'],['Aな/Nなら','Aな/Nほど'],['Aな/Nであれば','（Aな/Nで）あるほど'])],
  'によって':[f(['N1','Vること'],['によって','による＋N2'])],
  'ことにする|ことにした':[f(['Vる','Vない'],['ことにする','ことにした'])],
  'といけない|てはいけない':[f(['Vるといけない','Vてはいけない'],['から','ので'])],
  'さえ|ば':[pairs(['Vます','さえすれば/しなければ'],['Vて','さえいれば'],['Aいく/Aなで','さえあれば/なければ'],['Nさえ','Vば/Aいければ/Aななら/Nなら'])],
  'たって|だって':[pairs(['N/疑問詞','だって'],['Vた','って'],['N1だって','N2だって'])],
  '途中で|途中に':[f(['普通形','Nの'],['途中で','途中に'])],
  'から|にかけて':[f(['N1から'],['N2にかけて'])],
  'をする|をしている':[f(['N1'],['をしている','をした'],['N2']),f(['（N2は）N1'],['をしている'])],
  'も|ば|も':[f(['N1 も'],['Vば','Aいければ','Aな/Nなら'],['N2 も'])]
 };
 const partsOf=line=>{const out=[''];let depth=0;for(const c of line){if('(（'.includes(c))depth++;if(')）'.includes(c)&&depth)depth--;if(!depth&&(c==='+'||c==='＋'))out.push('');else out[out.length-1]+=c;}return out.map(x=>x.trim());};
 const neat=x=>{let s=x.replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').replace(/[、,]?\s*\.{3}$|[〜～、。]+$/g,'').replace(/^[〜～]+/,'').trim();if((s.match(/[(（]/g)||[]).length<(s.match(/[)）]/g)||[]).length)s=s.replace(/[)）]$/,'');return s.replace(/ ?([～〜]) ?/g,'$1').replace(/^([VNA]) (?=[ぁ-ゖ])/,'$1').replace(/\/$/,'');};
 function structure(lines,pattern){
  const key=String(pattern).normalize('NFKC').replace(/[①-⑳]|\d+$/g,'').split(/[\/]/).map(x=>x.split('~').map(flat).filter(Boolean).join('|')).join('|');if(SPECIAL[key])return SPECIAL[key];
  const pats=names(pattern),isPat=x=>{const y=flat(x).replace(/\(.*?\)/g,'');return y.split('/').some(z=>z.length>1&&pats.some(p=>p.includes(z)||z.includes(p)));};
  const rows=[];
  for(const line of lines){
   if(/^[〜～]/.test(line)&&!/[+＋]/.test(line)||!/[+＋]/.test(line)&&!SLOT.test(line)&&!isPat(line)&&flat(line).length>14||pats.includes(flat(line))&&/^[〜～]|[〜～](?=.)/.test(line)&&!/^[+＋]/.test(line))continue;
   const p=partsOf(line);if(p.length===1){rows.push(SLOT.test(line)?{l:p[0]}:{r:p[0]});continue;}
   if(!p.some(Boolean))continue;if(!p[0]){rows.push({r:p.slice(1).filter(Boolean).join(' ＋ ')});continue;}
   if(!p.at(-1)){rows.push({l:p.filter(Boolean).join(' ＋ ')});continue;}
   const at=p.findIndex((x,i)=>i&&(isPat(x)||!SLOT.test(x)&&i===p.length-1&&!isPat(p[0])));
   if(!SLOT.test(p[0])&&!/^[おご]$/.test(p[0]))rows.push({r:p.join(' ＋ ')});else if(at<0||/^(?:で|である)$/.test(p[at]))rows.push({l:p.join('')});else rows.push({l:p.slice(0,at).join(''),r:p.slice(at).join(' ＋ ')});
  }
  // Dòng kết thúc bằng "/" còn tiếp ở dòng sau.
  for(let i=rows.length-2;i>=0;i--)if(rows[i].l&&!rows[i].r&&/\/$/.test(rows[i].l)&&rows[i+1].l){rows[i].l+=rows[i+1].l;if(rows[i+1].r)rows[i].r=rows[i+1].r;rows.splice(i+1,1);}
  const first=rows.some(x=>/^[VNA]1/.test(x.l||'')),groups=[];let tail=[];
  for(const x of rows){if(x.l&&!x.r&&first&&/^[VNA]2/.test(x.l)){tail.push(x.l);continue;}const g=groups.at(-1);
   if(x.l&&x.r){if(g&&(!g.right.length||g.both))(g.left.push(x.l),g.right.push(x.r),g.both=true);else groups.push({left:[x.l],right:[x.r],both:true});continue;}
   const side=x.l?'left':'right';if(g&&(!g.last||g.last===side||!g[side].length)){g[side].push(x[side[0]]);g.last=side;}else groups.push({left:[],right:[],[side]:[x[side[0]]],last:side});}
  // Nhiều nhóm: nhóm thiếu một cột thuộc về nhóm bên cạnh (ví dụ ＋ところだ nằm giữa Vる, Vている và Vた).
  for(let i=0;i<groups.length;i++){const g=groups[i];if(g.left.length&&g.right.length)continue;const to=groups[i-1]||groups[i+1];if(!to)break;to.left.push(...g.left);to.right.push(...g.right);groups.splice(i--,1);}
  const uniq=a=>[...new Set(a.map(neat).filter(Boolean))];
  return groups.map(g=>f(uniq(g.left),uniq(g.right),uniq(tail))).filter(g=>g.left.length||g.right.length);
 }
 const jp1=s=>JP.test(s)&&!vietnamese(s);

 function parse(context,pattern){
  if(pending||!stamp)learn(pending||[]);
  const parts=names(pattern),doc={meaning:[],notes:[],caution:[],formulas:[],conj:[],examples:[],practice:[],words:[]};
  for(const page of pages(context)){
   if(page.lines.some((x,i)=>/^\p{Script=Han}$/u.test(x)&&/^\p{Lu}{2,}(?:\s|$)/u.test(page.lines[i+1]||'')))continue;   // trang giới thiệu chữ Hán
   if(page.type==='example')doc.examples.push(...examples(page,parts).list);
   else if(page.type==='practice')for(const p of practice(page,parts)){const same=doc.practice.at(-1);if(same&&(same.task===p.task||!p.task))same.items.push(...p.items);else doc.practice.push(p);}
   else if(page.type==='summary'){
    const sum={...doc,meaning:[],notes:[],caution:[],formulas:[],conj:[],words:[]},ja=[],keep=[];
    const {rest,pieces}=sift(page,parts);for(const line of rest){if(!formulaLine(line,parts)&&jp1(line)&&!MARK.test(line)&&!/^[〜～]/.test(line)){if(ja.length&&!/[。？！?!]$/.test(ja.at(-1)))ja[ja.length-1]=joinJa(ja.at(-1),line.replace(/^[❶-❿]/u,''));else ja.push(line.replace(/^[❶-❿]/u,''));}else keep.push(line);}
    notes({...page,lines:keep},parts,sum);doc.summary=sum.formulas[0];if(!doc.meaning.length)doc.meaning=sum.meaning;if(!doc.notes.length&&!doc.caution.length)doc.notes=sum.notes;
    const known=new Set(doc.examples.map(x=>flat(bare(x.ja)))),extra=ja.filter(x=>!known.has(flat(x))&&![...known].some(k=>k.includes(flat(x)))&&!doc.practice.some(p=>p.items.some(i=>flat(bare(i.q+i.a)).includes(flat(x)))));
    furigana(extra,pieces).texts.forEach(t=>doc.examples.push({n:0,ja:t,vi:'',words:[]}));
   }else notes(page,parts,doc);
  }
  const once=(list,skip=[])=>{const seen=new Set(skip);return list.filter(x=>{const k=flat(x.text).replace(/^[❶-❿]/u,'');return !seen.has(k)&&seen.add(k);});};
  doc.meaning=once(doc.meaning);doc.notes=once(doc.notes,doc.meaning.map(x=>flat(x.text).replace(/^[❶-❿]/u,'')));
  const lines=doc.formulas.find(x=>x.some(y=>!/^[〜～]/.test(y)))||doc.summary;doc.structure=lines?structure(lines,pattern):[];
  if(doc.summary&&lines!==doc.summary){const seen=new Set(doc.structure.flatMap(g=>g.right||[]));for(const g of structure(doc.summary,pattern))if(!g.pairs&&g.left.length&&g.right.length&&!g.right.some(x=>seen.has(x)))doc.structure.push(g);}
  return doc;
 }
 return {matches,use,learn,parse,pages,furigana,divide,word,names,formulaLine,flat,bare,SLOT,KANA_TOKEN,table:()=>table};
})();
if(typeof module==='object')module.exports=GrammarSlide;
