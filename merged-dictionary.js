'use strict';
// Data pack: Bunchaway + JMdict + JmdictFurigana. No network API, no personal words.
const MergedDictionary=(()=>{
 const FORMAT='nihongo-ja-vi-shards-v2', ROOT='dictionary/';
 const norm=x=>String(x??'').trim().normalize('NFKC').replace(/\s+/g,'');
 const hira=x=>norm(x).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const han=/[\p{Script=Han}々〆]/u, numeric=/[0-9０-９一二三四五六七八九十百千万億兆]/u;
 const strip=x=>String(x??'').replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 const validKana=x=>/^[ぁ-ゖゝゞー]+$/u.test(hira(x));
 let manifest=null, initPromise=null, cache=new Map(), failures=0;
 async function getJson(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),25000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json();}finally{clearTimeout(t);}}
 function init(){return initPromise??=(async()=>{try{const m=await getJson(ROOT+'manifest.json');if(m?.format!==FORMAT||!m.prefix||!Number.isInteger(m.shards)||m.shards<1||m.shards>999||!m.stats)throw Error('Manifest không hợp lệ');manifest=m;return m;}catch(e){initPromise=null;return null;}})();}
 function status(){return {count:manifest?.stats.viWords||0,auto:manifest?.stats.viAuto||0,source:manifest?.source||'',license:manifest?.license||'',failures,ready:!!manifest};}
 async function prepare(words){if(!await init())return;const groups=new Map();if(cache.size>12000)cache.clear();for(const w of words||[]){const k=norm(w);if(!k||k.length>160||cache.has(k))continue;const n=manifest.prefix[[...k][0]];if(!Number.isInteger(n)||n<0||n>=manifest.shards){cache.set(k,null);continue;}if(!groups.has(n))groups.set(n,new Set());groups.get(n).add(k);}
 const tasks=[...groups];let next=0;failures=0;await Promise.all(Array.from({length:Math.min(6,tasks.length)},async()=>{while(next<tasks.length){const [id,keys]=tasks[next++];try{const rows=await getJson(ROOT+String(id).padStart(3,'0')+'.json?v='+encodeURIComponent(manifest.version));if(!Array.isArray(rows))throw Error('Dữ liệu không hợp lệ');const found=new Map();for(const row of rows){if(Array.isArray(row)&&keys.has(row[0])&&Array.isArray(row[2]))found.set(row[0],row);}for(const k of keys)cache.set(k,found.get(k)||null);}catch(e){failures++;}}}));}
 function entry(w){return cache.get(norm(w))||null;}
 function select(w,reading='',allowUnique=true){const a=entry(w)?.[2]||[],r=hira(reading),match=a.find(x=>x[0]===r&&validKana(x[0]));if(match)return match;if(allowUnique&&a.length===1&&validKana(a[0][0])&&a[0][1])return a[0];return null;}
 function lookup(w,reading){const a=entry(w),r=select(w,reading,false);if(!a?.[1]||!a[3])return null;const only=a[2][0];if(!r&&hira(reading))return null;return {meaning:a[1],reading:only[0],pos:only[1],source:'Bunchaway · JMdict'};}
 function reference(w){const a=entry(w);return a?.[1]&&!a[3]?{meaning:a[1],readings:a[2].map(x=>x[0])}:null;}
 function reading(w,current=''){const rule=typeof FuriRules==='undefined'?current:FuriRules.reading(w,current||'');if(numeric.test(w)&&rule)return rule;return select(w,rule)?.[0]||rule;}
 function annotated(w,r){const x=select(w,r,false);if(!x||!han.test(w))return null;const ruby=x[2];if(ruby&&strip(ruby)===w)return ruby;return validKana(x[0])?'['+w+'|'+x[0]+']':null;}
 function wordSegments(text){if(typeof Intl.Segmenter!=='function')return [];return [...new Intl.Segmenter('ja',{granularity:'word'}).segment(text)].filter(x=>x.isWordLike).map(x=>({a:x.index,b:x.index+x.segment.length,w:x.segment}));}
 const inflectRows={u:['わ','い','え','お','って','った'],k:['か','き','け','こ','いて','いた'],g:['が','ぎ','げ','ご','いで','いだ'],s:['さ','し','せ','そ','して','した'],t:['た','ち','て','と','って','った'],n:['な','に','ね','の','んで','んだ'],b:['ば','び','べ','ぼ','んで','んだ'],m:['ま','み','め','も','んで','んだ'],r:['ら','り','れ','ろ','って','った']};
 function inflection(base,rd,pos,surface){if(base===surface)return rd;const p=pos.split(','),forms=new Map(),add=(w,r,s)=>forms.set(w+s,r+s),pol=['ます','ました','ません','ませんでした','ましょう'],neg=['ない','なかった','なくて','なければ','ないで'];const tail=(w,r,a)=>a.forEach(s=>add(w,r,s));
  for(const t of p){if(/^v5[ukgstnbmr](?:-|$)/.test(t)){const x=inflectRows[t[2]];if(!x)continue;let [a,i,e,o,te,ta]=x;if(t==='v5k-s'){te='って';ta='った';}const w=base.slice(0,-1),r=rd.slice(0,-1);tail(w+i,r+i,pol);tail(w+a,r+a,[...neg,'れる','れた','れて','れます','れました','れない','せる','せた','せて','せます','せました']);tail(w+e,r+e,['る','た','て','ます','ました','ない','ば']);add(w+o,r+o,'う');tail(w,r,[te,ta,te+'いる',te+'いた',te+'います',te+'いました']);}
   else if(t==='v1'||t==='v1-s'){const w=base.slice(0,-1),r=rd.slice(0,-1);tail(w,r,[...pol,...neg,'た','て','れば','よう','られる','られた','られて','られます','られました','させる','させた','させて','させます','ている','ていた','ています']);}
   else if(t==='adj-i'&&base.endsWith('い'))tail(base.slice(0,-1),rd.slice(0,-1),['かった','く','くて','くない','くなかった','ければ','さ']);
   else if(/^vs/.test(t)&&base.endsWith('する')){const w=base.slice(0,-2),r=rd.slice(0,-2);tail(w+'し',r+'し',[...pol,...neg,'た','て','よう','ている','ていた']);tail(w+'さ',r+'さ',['れる','れた','れて','れます','れました','せる','せた']);}}
  return forms.get(surface)||'';}
 function alignInflected(base,chosen,surface,rd){if(!chosen[2]||strip(chosen[2])!==base)return null;const tail=base.match(/[ぁ-ゖァ-ヶー]+$/u)?.[0]||'';if(!tail||!surface.startsWith(base.slice(0,-tail.length))||!chosen[2].endsWith(tail))return null;const prefix=base.slice(0,-tail.length),ruby=chosen[2].slice(0,-tail.length),sr=surface.slice(prefix.length);if(!validKana(sr))return null;const parsed=ContextRuby.parse(ruby+sr),r=ContextRuby.at(parsed,0,surface.length);return r?.reading===rd?ruby+sr:null;}
 function targets(s){const list=wordSegments(strip(s?.ja));for(const v of s?.vocab||[]){const w=strip(v.ja),surface=strip(v.surface||v.ja);if(!surface||!han.test(surface))continue;const t=strip(s.ja);for(let a=t.indexOf(surface);a>=0;a=t.indexOf(surface,a+surface.length)){let b=a+surface.length;if(han.test(t[a-1]||'')||han.test(t[b]||''))continue;list.push({a,b,w:surface,base:w,v});}}return list;}
 function collect(l){const keys=new Set();for(const s of l?.sentences||[]){for(const t of targets(s)){if(han.test(t.w)&&t.w.length>1)keys.add(t.w);if(t.base)keys.add(t.base);}for(const v of s.vocab||[])keys.add(strip(v.ja));}return [...keys];}
 function repairSentence(s){if(!s||typeof s.ja!=='string')return false;const original=s.ja,parsed=ContextRuby.parse(original),text=parsed.text;let patches=[];const ts=targets(s).sort((a,b)=>(b.v?1:0)-(a.v?1:0)||(b.b-b.a)-(a.b-a.a));
 for(const t of ts){const {a,b,w,base,v}=t;if(!han.test(w)||numeric.test(w)||w.length<2||patches.some(p=>a<p.b&&b>p.a))continue;const pre=text.slice(0,a),post=text.slice(b);if(/^(?:氏|さん|様|選手|監督|社長|議員|容疑者)/.test(post))continue;if(han.test(pre.slice(-1))||han.test(post[0]||''))continue;if(parsed.spans.some(p=>p.start<b&&p.end>a&&(p.start<a||p.end>b)))continue;
  const existing=ContextRuby.at(parsed,a,b)?.reading||'';let replacement=null;
  if(base&&base!==w){const choice=select(base,v?.reading||'',true);if(choice){const rd=inflection(base,choice[0],choice[1],w);if(rd)replacement=alignInflected(base,choice,w,rd);}}
  if(!replacement){const choice=select(w,existing||((base===w&&v)?v.reading:''),true);if(choice)replacement=annotated(w,choice[0]);}
  if(replacement&&strip(replacement)===w)patches.push({a,b,replacement});}
 if(patches.length){const keep=parsed.spans.filter(p=>!patches.some(x=>p.start<x.b&&p.end>x.a)).map(p=>({a:p.start,b:p.end,replacement:'['+p.base+'|'+p.reading+']'}));let out='',pos=0;for(const p of [...keep,...patches].sort((a,b)=>a.a-b.a)){if(p.a<pos)return false;out+=text.slice(pos,p.a)+p.replacement;pos=p.b;}out+=text.slice(pos);if(strip(out)===text)s.ja=out;}
 let changed=original!==s.ja;for(const v of s.vocab||[]){if(typeof v.ja!=='string')continue;const w=strip(v.ja);if(numeric.test(w))continue;const ctx=strip(v.surface||v.ja)===w?ContextRuby.lookup(ContextRuby.parse(s.ja),w)?.reading:'';const selected=select(w,ctx||v.reading,true);if(!selected)continue;const r=selected[0],ja=annotated(w,r);if(ja&&strip(ja)===w&&v.ja!==ja){v.ja=ja;changed=true;}if(v.reading!==r){v.reading=r;changed=true;}}
 return changed;}
 async function repairLesson(l){if(!l)return false;await prepare(collect(l));let changed=false;for(const s of l.sentences||[])if(repairSentence(s))changed=true;return changed;}
 return {init,status,prepare,entry,select,lookup,reference,reading,annotated,inflection,repairLesson,repairSentence};
})();
