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
