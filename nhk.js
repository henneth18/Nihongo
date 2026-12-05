/* NHK integration: only public URLs; no proxy, credentials or AI key. */
const NHK = (()=>{
 'use strict';
 const HOME='https://news.web.nhk/newsweb', EASY='https://news.web.nhk/news/easy/';
 const FEEDS=['https://news.web.nhk/n-data/conf/na/rss/cat0.xml','https://www.nhk.or.jp/rss/news/cat0.xml','https://www3.nhk.or.jp/rss/news/cat0.xml'];
 const HOSTS=new Set(['news.web.nhk','www.nhk.or.jp','www3.nhk.or.jp','www.nhk.jp']);
 function url(value){try{const u=new URL(String(value||'').trim());if(u.protocol!=='https:'||u.username||u.password||u.port||!HOSTS.has(u.hostname)||!/^\/(?:newsweb|news)(?:\/|$)/.test(u.pathname))return '';u.hash='';return u.href;}catch{return '';}}
 function rows(items){const found=new Map();for(const item of Array.isArray(items)?items:[]){const link=url(item?.url);if(!link||found.has(link)||!item?.title||typeof item.title!=='string')continue;found.set(link,{url:link,title:item.title.trim().slice(0,300),published:typeof item.published==='string'?item.published.slice(0,100):''});}return [...found.values()].filter(x=>x.title).slice(0,100);}
 function pick(items,previous='',random=Math.random){const all=rows(items),different=all.filter(x=>x.url!==previous),pool=different.length?different:all;return pool.length?pool[Math.floor(random()*pool.length)]:null;}
 async function getText(address,timeout=6500,fetcher=fetch){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetcher(address,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return {text:await r.text(),url:r.url||address};}finally{clearTimeout(timer);}}
 function parseRSS(raw){const d=new DOMParser().parseFromString(raw,'application/xml');if(d.querySelector('parsererror'))return [];return rows([...d.querySelectorAll('item')].map(e=>({title:e.querySelector('title')?.textContent,url:e.querySelector('link')?.textContent,published:e.querySelector('pubDate')?.textContent})));}
 async function list(){let cached=[];try{const r=await getText('./nhk-index.json',3500),j=JSON.parse(r.text);cached=rows(j.items);const age=Date.now()-Date.parse(j.updated);if(cached.length&&Number.isFinite(age)&&age>=-300000&&age<36*3600000)return {items:cached,stale:false};}catch{}
  const results=await Promise.allSettled(FEEDS.map(async f=>parseRSS((await getText(f)).text)));const fresh=rows(results.flatMap(r=>r.status==='fulfilled'?r.value:[]));if(fresh.length)return {items:fresh,stale:false};if(cached.length)return {items:cached,stale:true};throw Error('Không đọc được RSS NHK từ trình duyệt.');}
 const NOISE='rt,rp,script,style,noscript,nav,header,footer,aside,button,form,figure,figcaption,iframe,video,audio,svg,[hidden],[aria-hidden="true"],[role="navigation"],[role="complementary"],[class*="related" i],[class*="recommend" i],[class*="breadcrumb" i],[class*="ranking" i],[class*="share-button" i]';
 const BODY='[itemprop="articleBody"],#js-article-body,#article-body,#news_textbody,#news_textmore,.news_add,.article-body,.articleBody,.article__body,.content--detail-body,.content--detail-more,.content--detail-main,[class*="articleBody"],[class*="article-body"],[class*="article_content"],[class*="article-content"],[data-testid="article-body"]';
 const LEAD='#news_textsummary,.content--detail-summary,.article-summary,.article-lead,.article__lead';
 const BLOCK=/^(P|DIV|SECTION|ARTICLE|MAIN|H[1-6]|LI|BLOCKQUOTE|DD|DT|TD|TH|UL|OL|TABLE|TR|DL)$/;
 const clean=t=>String(t||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.replace(/[\t\u00a0 ]+/g,' ').trim()).filter(Boolean).join('\n');
 function nodeText(root){const copy=root.cloneNode(true);copy.querySelectorAll(NOISE).forEach(x=>x.remove());const out=[];function walk(n){if(n.nodeType===3){out.push(n.nodeValue.replace(/\s+/g,' '));return;}if(n.nodeType!==1&&n.nodeType!==11)return;if(n.tagName==='BR'){out.push('\n');return;}const block=BLOCK.test(n.tagName||'');if(block)out.push('\n');for(const ch of n.childNodes)walk(ch);if(block)out.push('\n');}walk(copy);return clean(out.join(''));}
 function compact(t){return String(t||'').replace(/\s+/g,'');}
 function candidate(t,title='',summary=''){const seen=new Set();const lines=clean(t).split('\n').filter(p=>{const k=compact(p);if(!k||k===compact(title)||seen.has(k)||!/[\u3040-\u30ff\u3400-\u9fff]/.test(k))return false;seen.add(k);return true;});const body=lines.join('\n\n'),c=compact(body),s=compact(summary).replace(/[.…]+$/,'');if(c.length<100||(c.match(/[。！？]/g)||[]).length<2||c.length>15000)return '';if(s&&(s.includes(c)||(c.includes(s)&&c.length-s.length<35)))return '';if(/海外からのアクセスについて|ご利用にあたって|ForUsersAbroad/.test(c)&&/確認しました|Iunderstand|サービスの利用を開始する/.test(c))return '';return body;}
 function extract(raw){const d=new DOMParser().parseFromString(raw,'text/html');const title=d.querySelector('meta[property="og:title"]')?.content||d.querySelector('h1')?.textContent||d.title||'';const summary=d.querySelector('meta[name="description"]')?.content||d.querySelector('meta[property="og:description"]')?.content||'';
  const visible=compact(d.body?.textContent);if(/海外からのアクセスについて|ご利用にあたって|ForUsersAbroad/.test(visible)&&/確認しました|Iunderstand|サービスの利用を開始する/.test(visible))return null;
  const out=[];function add(t){const c=candidate(t,title,summary);if(c)out.push(c);}
  function visit(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(visit);return;}if([x['@type']].flat().some(t=>['NewsArticle','Article','ReportageNewsArticle','AnalysisNewsArticle'].includes(t))&&typeof x.articleBody==='string'){add(/<(?:p|div|br|ruby)\b/i.test(x.articleBody)?nodeText(new DOMParser().parseFromString(x.articleBody,'text/html').body):x.articleBody);}Object.values(x).forEach(visit);}
  d.querySelectorAll('script[type="application/ld+json"]').forEach(n=>{try{visit(JSON.parse(n.textContent));}catch{}});
  const roots=[...d.querySelectorAll(BODY+','+LEAD)];if(d.querySelector(BODY))add(roots.filter(x=>!roots.some(y=>x!==y&&y.contains(x))).map(nodeText).join('\n'));
  if(!out.length)return null;return {title:clean(title).slice(0,300),text:out.sort((a,b)=>b.length-a.length)[0]};}
 async function article(address){const u=url(address);if(!u)throw Error('Chỉ hỗ trợ link HTTPS bài NHK.');const r=await getText(u,10000);if(!url(r.url))throw Error('NHK chuyển hướng ra ngoài trang tin.');const a=extract(r.text);if(!a)throw Error('Không xác định được thân bài NHK đầy đủ hoặc NHK yêu cầu xác nhận.');return {...a,url:url(r.url)};}
 // Only change pasted rich text when ruby readings are actually present. Never
 // guess which kana in plain text are duplicates or change the original manually.
 function cleanRubyClipboard(html){if(!html||!/<(?:rt|rp)(?:\s|>)/i.test(html))return '';const d=new DOMParser().parseFromString(html,'text/html');if(!d.querySelector('ruby rt,ruby rp'))return '';return nodeText(d.body);}
 const PACKET_PREFIX='NIHONGO_NHK_V1\n';
 function isPacket(raw){return typeof raw==='string'&&raw.replace(/^\uFEFF/,'').startsWith('NIHONGO_NHK_V1');}
 function parsePacket(raw){
  if(!isPacket(raw)||raw.length>120000)throw Error('Dữ liệu Copy NHK không hợp lệ hoặc quá dài.');
  const normalized=raw.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
  if(!normalized.startsWith(PACKET_PREFIX))throw Error('Sai định dạng Copy NHK.');
  let p;try{p=JSON.parse(normalized.slice(PACKET_PREFIX.length));}catch{throw Error('Dữ liệu Copy NHK bị thiếu hoặc lỗi JSON.');}
  const u=url(p?.url);if(!u||typeof p.title!=='string'||p.title.length>300||typeof p.text!=='string'||!['article','selection'].includes(p.scope))throw Error('Thiếu nội dung hoặc nguồn NHK hợp lệ.');
  const text=p.text.trim();if(text.length<20||text.length>15000||!/[\u3040-\u30ff\u3400-\u9fff]/.test(text))throw Error('Bài cần có 20–15.000 ký tự và nội dung tiếng Nhật. Chọn một phần bài nếu quá dài.');
  return {url:u,title:p.title.trim(),text,scope:p.scope};
 }
 // This function is serialized into a self-contained bookmarklet. No fetch, storage,
 // cookies, remote scripts, or API keys. Only visible content on the current NHK page.
 function copyOnNHK(){
  const u=new URL(location.href);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!['news.web.nhk','www.nhk.or.jp','www3.nhk.or.jp','www.nhk.jp'].includes(u.hostname)||!/^\/(newsweb|news)(\/|$)/.test(u.pathname)){alert('Hãy mở bài báo NHK gốc trước khi bấm Copy NHK.');return;}
  u.hash='';
  const noise='rt,rp,script,style,noscript,nav,header,footer,aside,button,form,figure,figcaption,iframe,video,audio,svg,[hidden],[aria-hidden="true"],[role="navigation"],[role="complementary"],[class*="related" i],[class*="recommend" i],[class*="breadcrumb" i],[class*="ranking" i],[class*="share-button" i]';
  const body='[itemprop="articleBody"],#js-article-body,#article-body,#news_textbody,#news_textmore,.news_add,.article-body,.articleBody,.article__body,.content--detail-body,.content--detail-more,.content--detail-main,[class*="articleBody"],[class*="article-body"],[class*="article_content"],[class*="article-content"],[data-testid="article-body"]';
  const lead='#news_textsummary,.content--detail-summary,.article-summary,.article-lead,.article__lead';
  const blocks=/^(P|DIV|SECTION|ARTICLE|MAIN|H[1-6]|LI|BLOCKQUOTE|DD|DT|TD|TH|UL|OL|TABLE|TR|DL)$/;
  const clean=t=>String(t||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.replace(/[\t\u00a0 ]+/g,' ').trim()).filter(Boolean).join('\n\n');
  function visible(e){for(let x=e;x&&x.nodeType===1;x=x.parentElement){const s=getComputedStyle(x);if(x.matches(noise)||s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||s.opacity==='0'||s.contentVisibility==='hidden')return false;}return true;}
  function read(root,live,range=null){const out=[];function walk(n){if(range&&!range.intersectsNode(n))return;if(n.nodeType===3){if(live&&!visible(n.parentElement))return;const start=range&&range.startContainer===n?range.startOffset:0,end=range&&range.endContainer===n?range.endOffset:n.nodeValue.length;out.push(n.nodeValue.slice(start,end).replace(/\s+/g,' '));return;}if(n.nodeType!==1&&n.nodeType!==11)return;if(n.nodeType===1&&(n.matches(noise)||(live&&!visible(n))))return;if(n.tagName==='BR'){out.push('\n');return;}const block=blocks.test(n.tagName||'');if(block)out.push('\n');for(const ch of n.childNodes)walk(ch);if(block)out.push('\n');}walk(root);return clean(out.join(''));}
  if([...document.querySelectorAll('dialog[open],[aria-modal="true"]')].some(visible)){alert('Hãy đóng hộp thoại hoặc hoàn tất xác nhận trên NHK trước khi sao chép bài.');return;}
  const heading=[...document.querySelectorAll('h1')].find(visible);
  const title=(heading?read(heading,true):document.title).slice(0,300);
  const selection=getSelection();let text='',scope='article';
  if(selection&&selection.rangeCount&&!selection.isCollapsed&&selection.toString().trim()){
   const fragments=[];for(let i=0;i<selection.rangeCount;i++){const r=selection.getRangeAt(i),root=r.commonAncestorContainer;const e=root.nodeType===1?root:root.parentElement;if(e&&visible(e))fragments.push(read(root,true,r));}text=clean(fragments.join('\n'));scope='selection';
  }else{
   let roots=[...document.querySelectorAll(body)].filter(visible);
   if(roots.length)roots.push(...[...document.querySelectorAll(lead)].filter(visible));
   else roots=[...document.querySelectorAll('main article,article')].filter(visible);
   roots=[...new Set(roots)].filter(x=>!roots.some(y=>x!==y&&y.contains(x))).sort((a,b)=>a.compareDocumentPosition(b)&2?1:-1);
   text=clean(roots.map(x=>read(x,true)).join('\n'));
   if(title&&text.startsWith(title+'\n'))text=text.slice(title.length).trim();
   if(text.length<100||(text.match(/[。！？]/g)||[]).length<2){alert('Không nhận diện được thân bài đang hiển thị. Hãy xác nhận NHK ONE nếu cần, hoặc bôi đen phần bài báo muốn nhập rồi bấm Copy NHK lại.');return;}
  }
  if(text.length<20||text.length>15000||!/[\u3040-\u30ff\u3400-\u9fff]/.test(text)){alert('Nội dung chưa hợp lệ hoặc vượt 15.000 ký tự. Hãy chọn một đoạn tiếng Nhật vừa đủ rồi thử lại.');return;}
  if(/海外からのアクセスについて|ご利用にあたって|For Users Abroad/.test(text)&&/確認しました|I understand|サービスの利用を開始する/.test(text)){alert('Hãy hoàn tất xác nhận trên NHK trước khi sao chép bài.');return;}
  const payload='NIHONGO_NHK_V1\n'+JSON.stringify({url:u.href,title,text,scope});
  function manual(){const dialog=document.createElement('dialog'),label=document.createElement('p'),area=document.createElement('textarea'),close=document.createElement('button');label.textContent='Copy NHK: chọn toàn bộ nội dung bên dưới, sao chép rồi dán vào ô Văn bản tiếng Nhật trong Nihongo Loop.';area.value=payload;area.readOnly=true;area.rows=10;area.cols=48;area.style.cssText='width: min(75vw,600px);max-width:100%;';close.textContent='Đóng';close.onclick=()=>dialog.remove();dialog.append(label,area,close);document.body.append(dialog);try{dialog.showModal();area.select();}catch{dialog.remove();prompt('Sao chép nội dung này vào Nihongo Loop:',payload);}}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(payload).then(()=>alert('Đã sao chép '+(scope==='selection'?'đoạn đã chọn':'bài NHK')+' ('+text.length+' ký tự). Quay lại Nihongo Loop, dán vào ô Văn bản tiếng Nhật (Ctrl+V). Nguồn sẽ tự gắn. Hãy kiểm tra nội dung trước khi học.'),manual);else manual();
 }
 function bookmarklet(){return 'javascript:'+encodeURIComponent('void ('+copyOnNHK.toString()+')()');}
 return {HOME,EASY,url,rows,pick,list,article,cleanRubyClipboard,candidate,getText,parseRSS,isPacket,parsePacket,bookmarklet};
})();
if(typeof module!=='undefined')module.exports=NHK;
