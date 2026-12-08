'use strict';
// Local lexical aliases. No personal data is shipped or sent to the AI.
const VocabLex=(()=>{
 const han=/[\p{Script=Han}々〆]/u, kana=/^[ぁ-ゖァ-ヶー]+$/u;
 const hira=s=>String(s||'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'');
 const plain=s=>String(s||'').replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 const aliases=[['子供','子ども'],['分かる','わかる'],['出来る','できる'],['有る','ある'],['無い','ない'],['色々','いろいろ'],['様々','さまざま'],['一人','ひとり'],['二人','ふたり'],['一緒','いっしょ'],['行う','行なう'],['取り組む','取組む'],['受け付け','受付'],['取り扱い','取扱い']];
 function variants(raw){let s=norm(raw).replace(/\([^)]*\)/g,'').replace(/「な」|「の」|「する」/g,'').replace(/(?<=[\p{Script=Han}々])\[[ぁ-ゖァ-ヶー]+\]/gu,'');let a=[s,s.replace(/\[[^\]]*\]/g,''),s.replace(/[\[\]]/g,'')];return [...new Set(a.flatMap(v=>v.split(/[/／・、]/)).map(v=>v.replace(/^[~～]+|[~～。！？!?：:]+$/g,'')).filter(v=>v&&/^[\p{Script=Han}々ぁ-ゖァ-ヶー]+$/u.test(v)))];}
 const rows={う:['わ','い','う','え','お','って','った'],く:['か','き','く','け','こ','いて','いた'],ぐ:['が','ぎ','ぐ','げ','ご','いで','いだ'],す:['さ','し','す','せ','そ','して','した'],つ:['た','ち','つ','て','と','って','った'],ぬ:['な','に','ぬ','ね','の','んで','んだ'],ぶ:['ば','び','ぶ','べ','ぼ','んで','んだ'],む:['ま','み','む','め','も','んで','んだ'],る:['ら','り','る','れ','ろ','って','った']};
 const irregularGodan=new Set(['入る','走る','帰る','切る','知る','要る','減る','滑る','握る','参る','限る','混じる','交じる','蹴る','焦る','喋る','散る','練る','照る','湿る','茂る','遮る','裏切る','握る','振り返る','蘇る','嘲る','罵る','漲る','覆る','滅入る','弄る','詰る','いじる','かじる','しゃべる','ちぎる','かえる']);
 const masuBack={'い':'う','き':'く','ぎ':'ぐ','し':'す','ち':'つ','に':'ぬ','び':'ぶ','み':'む','り':'る'};
 function rdList(r){return [...new Set(hira(r).split(/[\s・/／]+/).filter(x=>kana.test(x)))];}
 // Classify only plausible verbs; explicit polite forms and kana readings guide る verbs.
 function entries(row){let out=[];for(let w of new Set([...variants(row.headword),...(row.keys||[]).flatMap(variants)])){let readings=rdList(row.reading);if(!readings.length&&kana.test(w))readings=[hira(w)]; if(!readings.length)readings=[''];for(let r of readings){let base=w,rd=r,type='';if(/します$/.test(w)&&w.length>3){base=w.slice(0,-3)+'する';rd=r.endsWith('します')?r.slice(0,-3)+'する':r.endsWith('する')?r:r?r+'する':'';type='suru';}else if(w==='します'){base='する';rd='する';type='suru';}else if(w==='来ます'){base='来る';rd='くる';type='kuru';}else if(/ます$/.test(w)&&w.length>2){let stem=w.slice(0,-2),sr=r.endsWith('ます')?r.slice(0,-2):'',last=stem.slice(-1);if(sr&&masuBack[last]){base=stem.slice(0,-1)+masuBack[last];rd=sr.slice(0,-1)+masuBack[last];type='godan';}else if(sr){base=stem+'る';rd=sr+'る';type='ichidan';}else continue;}else if(w.endsWith('する'))type='suru';else if(w==='来る')type='kuru';else if(han.test(w)&&rows[w.slice(-1)]&&r.endsWith(hira(w.slice(-1)))){let ending=w.slice(-1);if(ending==='る'){type=irregularGodan.has(w)||!/[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]る$/.test(r)?'godan':'ichidan';}else type='godan';}
 // ます-form guesses can be ambiguous (e.g. 起きます); explicit dictionary forms in reading win.
 if(w.endsWith('ます')&&!w.endsWith('します')&&w!=='来ます'){const dr=readings.find(x=>/[うくぐすつぬぶむる]$/.test(x)&&!x.endsWith('ます'));if(dr){if(dr.endsWith('る')&&r.endsWith('ます')&&dr.slice(0,-1)===r.slice(0,-2)){base=w.slice(0,-2)+'る';rd=dr;type='ichidan';}}else if(['起きます','借ります','降ります','浴びます','足ります','過ぎます','伸びます','閉じます','落ちます','信じます','感じます','生きます','飽きます','似ます','煮ます','着ます','見ます','います','できます','用います','報います'].includes(w)){base=w.slice(0,-2)+'る';rd=r.endsWith('ます')?r.slice(0,-2)+'る':'';type='ichidan';}}
 out.push({word:w,reading:r,base,rd,type});}}
 return out;}
 function index(data){let exact=new Map(),forms=new Map();function put(map,s,r,b,br){if(!s)return;let a=map.get(s)||[];if(!a.some(x=>x.reading===r&&x.base===b&&x.baseReading===br))a.push({reading:r,base:b,baseReading:br});map.set(s,a);}
 function add(e){let {word,reading,base,rd,type}=e;put(exact,word,reading,base,rd);put(exact,base,rd,base,rd);if(kana.test(word))put(exact,hira(word),reading,base,rd);if(kana.test(base))put(exact,hira(base),rd,base,rd);for(const group of aliases)if(group.includes(base))for(const v of group)put(exact,v,rd,base,rd);if(!type||!rd)return;let bs=base.slice(0,-1),rs=rd.slice(0,-1);const f=(s,r)=>put(forms,s,r,base,rd), tail=(s,r,ends)=>ends.forEach(x=>f(s+x,r+x));
 const polite=['ます','ました','ません','ませんでした','ましょう'];const neg=['ない','なかった','なくて','なければ','ないで'];const after=['','いる','いた','います','いました','いない','おく','おいた','しまう','しまった','ください'];
 if(type==='godan'){const a=rows[base.slice(-1)];if(!a)return;let [m,i,u,e,o,t,p]=a;if(base==='行く'){t='って';p='った';}tail(bs+i,rs+i,polite);tail(bs+m,rs+m,neg);tail(bs+m,rs+m,['れる','れた','れて','れます','れました','れない','れている','れていた','せる','せた','せて','せます','せました']);tail(bs+e,rs+e,['る','た','て','ます','ました','ない','ば']);f(bs+o+'う',rs+o+'う');tail(bs+t,rs+t,after);f(bs+p,rs+p);}
 if(type==='ichidan'){tail(bs,rs,[...polite,...neg,'た','れば','よう','ろ','られる','られた','られて','られます','られました','させる','させた','させて','させます']);tail(bs+'て',rs+'て',after);}
 if(type==='suru'){let s=base.slice(0,-2),r=rd.slice(0,-2);put(exact,s,r,base,rd);tail(s+'し',r+'し',[...polite,...neg,'た','よう']);tail(s+'して',r+'して',after);tail(s+'さ',r+'さ',['れる','れた','れて','れます','れました','せる','せた','せて']);}
 if(type==='kuru'){for(const [s,r] of [['来た','きた'],['来て','きて'],['来ない','こない'],['来ます','きます'],['来ました','きました'],['来られる','こられる']])f(s,r);}
 }
 for(const row of data||[])for(const e of entries(row))add(e);
 // Adjective inflections from confirmed dictionary entries, not arbitrary kanji stems.
 for(const [w,a] of exact)if(han.test(w)&&w.endsWith('い')&&!w.endsWith('ない')&&!/^(?:違い|出会い|付き合い|付き添い|お願い|話し合い|問い合わせ|お祝い|祝い|支払い|払い|扱い|狙い|使い|思い|願い|戦い|争い|笑い|習い|習わし|買い|売買|占い|誘い|見習い|間違い|手伝い|洗い|言い|祝い|思いやり)$/.test(w))for(const e of a)if(e.reading.endsWith('い'))for(const t of ['かった','く','くて','くない','くなかった','ければ','さ'])put(forms,w.slice(0,-1)+t,e.reading.slice(0,-1)+t,w,e.reading);
 return {exact,forms};}
 function match(idx,w,r=''){w=norm(w);r=hira(r);let a=[...(idx.exact.get(w)||[]),...(idx.forms.get(w)||[])];if(kana.test(w)){const h=hira(w);a.push(...(idx.exact.get(h)||[]),...(idx.forms.get(h)||[]));}return a.some(x=>!r||!x.reading||hira(x.reading)===r);}
 function span(idx,parts,i,parsed,offset){let word='',best=0;for(let j=i;j<Math.min(parts.length,i+12);j++){if(!/^[\p{Script=Han}々ぁ-ゖァ-ヶー]+$/u.test(parts[j]))break;word+=parts[j];let r=ContextRuby.at(parsed,offset,offset+word.length)?.reading||'';if(match(idx,word,r))best=j-i+1;}return best;}
 return {variants,index,match,span,entries};
})();
