'use strict';
// Derive readings only from the annotated occurrence in this sentence.
const ContextRuby=(()=>{
 const han=/[\p{Script=Han}々〆]/u, kana=/^[ぁ-ゖ゙゚ゝゞァ-ヺーヽヾ]+$/u;
 const str=x=>typeof x==='string'?x:'', hira=x=>str(x).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const plain=x=>str(x).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 function parse(x){let text='',spans=[],pos=0;x=str(x);for(const m of x.matchAll(/\[([^\[\]|]+)\|([^\[\]]+)\]/g)){text+=x.slice(pos,m.index);let start=text.length;text+=m[1];if(han.test(m[1])&&kana.test(m[2]))spans.push({start,end:text.length,base:m[1],reading:hira(m[2])});pos=m.index+m[0].length;}return {text:text+x.slice(pos),spans};}
 function at(p,start,end){let pos=start,reading='',ja='';for(const s of p.spans){if(s.end<=start||s.start>=end)continue;if(s.start<start||s.end>end)return null;const gap=p.text.slice(pos,s.start);if(gap&&!kana.test(gap))return null;reading+=hira(gap)+s.reading;ja+=gap+'['+s.base+'|'+s.reading+']';pos=s.end;}const tail=p.text.slice(pos,end);if(tail&&!kana.test(tail))return null;reading+=hira(tail);ja+=tail;return kana.test(reading)?{ja,reading}:null;}
 function lookup(p,word){if(!word||!han.test(word))return null;let found=null;for(let i=p.text.indexOf(word);i>=0;i=p.text.indexOf(word,i+1)){const r=at(p,i,i+word.length);if(!r||found&&found.reading!==r.reading)return null;found=r;}return found;}
 function sync(s){if(!s||!Array.isArray(s.vocab))return false;const p=parse(s.ja);let changed=false;for(const v of s.vocab){if(!v||typeof v.ja!=='string')continue;const word=plain(v.ja),surface=plain(v.surface)||word,r=lookup(p,surface);if(!r)continue;const set=(k,val)=>{if(v[k]!==val){v[k]=val;changed=true;}};set('surfaceReading',r.reading);if(word===surface){set('ja',r.ja);set('reading',r.reading);}}
 return changed;}
 function lesson(l){let changed=false;for(const s of l?.sentences||[])if(sync(s))changed=true;return changed;}
 return {parse,at,lookup,sync,lesson};
})();

// Grammar evidence is a literal span of the original Japanese sentence.
// Local checks are conservative, not a complete Japanese parser.
const GrammarGuard=(()=>{
 const str=x=>typeof x==='string'?x:'', plain=x=>str(x).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');
 const terms=[['volitional','ý chí'],['potential','khả năng'],['passive','bị động'],['causative','sai khiến'],['imperative','mệnh lệnh'],['conditional','điều kiện'],['dictionary','từ điển'],['plain','thông thường'],['negative','phủ định'],['polite','lịch sự']].map(([en,v])=>[new RegExp('(?:thể\\s+)?\\b'+en+'(?:\\s+form)?\\b','gi'),'thể '+v]);
 function vi(x){let t=str(x);for(const [re,v] of terms)t=t.replace(re,v);return t;}
 function applicable(pattern,text){const p=plain(pattern).normalize('NFKC').replace(/\s+/g,'');
   // Require the named predicate, including common conjugated forms, not just ～ようと.
   if(/(?:と|って)(?:思う|思い|思っ|思わ|思え|思お|おもう|おもい|おもっ|おもわ|おもえ|おもお)/.test(p)&&!/(?:と|って)\s*(?:は\s*|も\s*|だけ\s*)?(?:思[ういっわえお]|おも[ういっわえお])/.test(text))return false;
   return true;
 }
 function sync(s,strict=false,source){if(!s||!Array.isArray(s.grammar))return false;const text=typeof source==='string'?source:typeof s.original==='string'?s.original:plain(s.ja);let changed=false,removed=0;const kept=[];
   for(const g of s.grammar){if(!g||typeof g.pattern!=='string'){removed++;continue;}const ev=plain(g.evidence).trim();if((strict||g.evidence!==undefined)&&(!ev||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ev)||!text.includes(ev))||!applicable(g.pattern,ev||text)){removed++;continue;}
     for(const k of ['structure','meaning','usage','pattern'])if(typeof g[k]==='string'){const t=vi(g[k]);if(t!==g[k]){g[k]=t;changed=true;}}
     if(ev&&g.evidence!==ev){g.evidence=ev;changed=true;}kept.push(g);
   }
   if(removed){s.grammar=kept;s.grammarOmitted=(Number.isInteger(s.grammarOmitted)?s.grammarOmitted:0)+removed;changed=true;}return changed;
 }
 function lesson(l,strict=false){let changed=false;const rejected=new Set(),kept=new Set();for(const s of l?.sentences||[]){const before=(s.grammar||[]).map(g=>g?.source);if(sync(s,strict))changed=true;const after=new Set((s.grammar||[]).map(g=>g.source));for(const id of before)if(!after.has(id))rejected.add(id);for(const id of after)kept.add(id);}if(Array.isArray(l?.focusUsed)){const f=l.focusUsed.filter(id=>!rejected.has(id)||kept.has(id));if(f.length!==l.focusUsed.length){l.focusUsed=f;changed=true;}}return changed;}
 return {vi,sync,lesson,applicable};
})();
