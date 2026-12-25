'use strict';
// Liên kết tên mẫu ngữ pháp trong mọi phần giải thích tới mục tương ứng trong Kho ngữ pháp.
// name()/prose() chỉ đánh dấu; refresh() mới bật liên kết cho mẫu thật sự có trong kho,
// nên bài vẽ trước khi kho được mở vẫn có liên kết sau đó. Mẫu ngoài kho giữ nguyên dạng chữ.
const GrammarLink=(()=>{
 const JP='\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー々〆';
 const HAS_JP=new RegExp('['+JP+']','u'), CORE=new RegExp('['+JP+'~]+','gu');
 const RUN=new RegExp('(?:\\[[^\\[\\]|]+\\|[^\\[\\]|]+\\]|['+JP+'～〜~])+','gu');
 const str=x=>typeof x==='string'?x:'';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ruby=s=>esc(s).replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g,'<ruby>$1<rt>$2</rt></ruby>');
 const plain=s=>str(s).replace(/\[([^\[\]|]+)\|[^\[\]]+\]/g,'$1');

 // "V(thể từ điển) + ために" → ために ; "A／B" → A, B ; "に対して(は)" → に対して, に対しては
 function cores(pattern){
  const out=new Set(),text=plain(pattern).normalize('NFKC').replace(/[～〜…]+/g,'~');
  for(const part of text.split(/[\/,;、・|]|\s+hoặc\s+/)){
   const optional=part.replace(/\(([^()]*)\)/g,(_,x)=>HAS_JP.test(x)&&!/\p{Script=Latin}/u.test(x)?x:' ');
   for(const v of [part.replace(/\([^()]*\)/g,' '),optional]){
    const core=(v.match(CORE)||[]).join('~').replace(/~+/g,'~').replace(/^~|~$/g,'');if(core&&HAS_JP.test(core))out.add(core);
   }
  }return [...out];
 }
 // Khác biệt chỉ về cách ghi: つもりだ/つもり, Vることにする/ことにする.
 function loose(core){const out=new Set([core]);const a=core.replace(/^(?:る|た)(?=こと|ほう|かも|よう)/,'');out.add(a);for(const x of [core,a])out.add(x.replace(/(つもり|はず|わけ|べき|ところ)(?:だ|です|である)$/,'$1'));return [...out];}

 let cached=null,index=null;
 function rows(){try{return Array.isArray(library?.grammar)?library.grammar:[];}catch{return [];}}
 function table(){
  const list=rows();if(cached===list&&index)return index;
  const ids=new Set(),strict=new Map(),soft=new Map(),add=(m,k,id)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(id);};
  for(const g of list){if(!g||typeof g.id!=='string')continue;ids.add(g.id);for(const c of cores(g.pattern)){add(strict,c,g.id);for(const l of loose(c))add(soft,l,g.id);}}
  cached=list;return index={ids,strict,soft};
 }
 function resolve(pattern,source,prose=false){
  const t=table();if(source&&t.ids.has(source))return [source];
  const cs=cores(pattern).filter(c=>!prose||c.length>1),collect=(m,keys)=>[...new Set(keys.flatMap(k=>[...(m.get(k)||[])]))];
  const exact=collect(t.strict,cs);return exact.length||prose?exact:collect(t.soft,cs.flatMap(loose));
 }

 let queued=false;
 function queue(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;refresh();});}
 function name(pattern,source,html){queue();return `<span data-gl="${esc(str(pattern))}" data-gl-src="${esc(str(source))}">${html??esc(pattern)}</span>`;}
 // Chữ Việt giữ nguyên; mỗi cụm tiếng Nhật trùng trọn vẹn với một mẫu trong kho sẽ thành liên kết.
 function prose(text,{furigana=false}={}){
  const s=str(text),show=furigana?ruby:esc;let out='',at=0;
  for(const m of s.matchAll(RUN)){out+=show(s.slice(at,m.index));out+=HAS_JP.test(m[0])?`<span data-gl="${esc(m[0])}" data-gl-prose>${show(m[0])}</span>`:show(m[0]);at=m.index+m[0].length;}
  queue();return out+show(s.slice(at));
 }
 function refresh(){
  const all=rows();
  for(const el of document.querySelectorAll('[data-gl]')){
   const inText=el.hasAttribute('data-gl-prose');let ids=resolve(el.dataset.gl,el.dataset.glSrc,inText);
   if(inText&&ids.length){const own=el.closest('.gram')?.querySelector('strong [data-gl]');if(own){const self=resolve(own.dataset.gl,own.dataset.glSrc);if(ids.some(id=>self.includes(id)))ids=[];}const host=el.closest('.libraryitem')?.dataset.grammarId;if(host&&ids.includes(host))ids=[];}
   if(ids.length){const g=all.find(x=>x.id===ids[0]);el.className='gram-link';el.dataset.glIds=JSON.stringify(ids);el.setAttribute('role','button');el.tabIndex=0;el.title=ids.length>1?`Mở ${ids.length} mục trong Kho ngữ pháp`:`${g.pattern} — ${g.meaning} · Mở trong Kho ngữ pháp`;}
   else if(el.dataset.glIds){el.className='';delete el.dataset.glIds;for(const a of ['role','tabindex','title'])el.removeAttribute(a);}
  }
 }

 function open(ids,from){
  const wanted=new Set(ids),box=document.getElementById('search'),host=from?.closest('.libraryitem')?.dataset.grammarId,back={view,y:window.scrollY,from,host,query:box?.value||''};
  if(box)box.value='';
  setView('library');
  const list=document.getElementById('grammarList'),items=[...list.querySelectorAll('.libraryitem')],hits=items.filter(x=>wanted.has(x.dataset.grammarId));
  if(!hits.length)return;
  for(const x of hits){x.open=true;x.classList.add('gram-target');}
  if(hits.length>1)for(const x of items)x.hidden=!wanted.has(x.dataset.grammarId);
  const bar=document.createElement('div');bar.className='gram-back';
  const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.onclick=fn;bar.append(b);return b;};
  button('← Quay lại phần giải thích',()=>{if(back.host&&box)box.value=back.query;setView(back.view);if(back.host)for(const x of document.querySelectorAll('.libraryitem'))if(x.dataset.grammarId===back.host)x.open=true;requestAnimationFrame(()=>{window.scrollTo({top:back.y,behavior:'instant'});if(back.from?.isConnected)back.from.focus({preventScroll:true});});});
  if(hits.length>1){const note=document.createElement('span');note.className='muted';note.textContent=`${hits.length} mục khớp với mẫu này`;const all=button('Hiện toàn bộ kho',()=>{for(const x of items)x.hidden=false;all.remove();note.remove();bar.scrollIntoView({block:'start'});});bar.append(note);}
  hits[0].before(bar);bar.scrollIntoView({block:'start'});hits[0].querySelector('summary')?.focus({preventScroll:true});
 }
 function activate(e){const el=e.target.closest?.('.gram-link');if(!el||!el.dataset.glIds)return;e.preventDefault();e.stopPropagation();open(JSON.parse(el.dataset.glIds),el);}
 document.addEventListener('click',activate);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')activate(e);});
 return {name,prose,refresh,resolve,cores,open};
})();
