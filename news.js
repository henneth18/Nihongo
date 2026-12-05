/* Source HTML only. Cloudflare Worker transport; no AI-generated news. */
const News = (()=>{
 'use strict';
 const SOURCES=Object.freeze({
  fnn:{name:'FNN Prime Online',home:'https://www.fnn.jp/',pages:['https://www.fnn.jp/list/feed/rss','https://www.fnn.jp/articles','https://www.fnn.jp/'],host:'www.fnn.jp'},
  tbs:{name:'TBS NEWS DIG',home:'https://newsdig.tbs.co.jp/',pages:['https://newsdig.tbs.co.jp/articles/','https://newsdig.tbs.co.jp/'],host:'newsdig.tbs.co.jp'}
 });
 function sourceFor(value){try{const u=new URL(String(value||'').trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return '';if(u.hostname==='www.fnn.jp'||u.hostname==='fnn.jp')return 'fnn';if(u.hostname==='newsdig.tbs.co.jp')return 'tbs';return '';}catch{return '';}}
 function articleLink(value,source=''){try{const u=new URL(String(value||'').trim()),kind=sourceFor(u.href);if(!kind||(source&&source!==kind))return '';const pattern=kind==='fnn'?/^\/articles\/-\/(\d+)\/?$/:/^\/articles\/(?:[a-z0-9_-]+\/)*(?:-\/)?(\d+)\/?$/i;const m=u.pathname.match(pattern);if(!m)return '';u.hostname=SOURCES[kind].host;u.pathname=u.pathname.replace(/\/$/,'');u.search='';u.hash='';return u.href;}catch{return '';}}
 // Historical links may still be displayed in existing lessons, but cannot be fetched as news.
 function historyLink(value){const active=articleLink(value);if(active)return active;try{const u=new URL(String(value||'').trim());if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['news.web.nhk','www.nhk.or.jp','www3.nhk.or.jp','www.nhk.jp'].includes(u.hostname)&&/^\/(newsweb|news)(\/|$)/.test(u.pathname)){u.hash='';return u.href;}}catch{}return '';}
 function rows(items,source=''){const found=new Map();for(const item of Array.isArray(items)?items:[]){const link=articleLink(item?.url,source);if(!link||found.has(link)||typeof item?.title!=='string')continue;const title=item.title.replace(/\s+/g,' ').trim().slice(0,300);if(title.length<4||!/[\u3040-\u30ff\u3400-\u9fff]/.test(title))continue;found.set(link,{url:link,title,published:typeof item.published==='string'?item.published.slice(0,100):''});}return [...found.values()].slice(0,100);}
 function pick(items,previous='',random=Math.random,source=''){const all=rows(items,source),different=all.filter(x=>x.url!==articleLink(previous)),pool=different.length?different:all;return pool.length?pool[Math.floor(random()*pool.length)]:null;}
 // A template's contents stay inert and are never inserted into the live document.
 // Unlike an HTML document parsed with DOMParser, this prevents resource/event activation.
 function parseInertHTML(raw){const detached=document.implementation.createHTMLDocument('');const template=detached.createElement('template');template.innerHTML=String(raw||'');return template.content;}
 function parseList(raw,address,source){let items=[];if(/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:rss|feed|rdf:RDF)(?:\s|>)/i.test(raw)&&! /<!DOCTYPE|<!ENTITY/i.test(raw)){const xml=new DOMParser().parseFromString(raw,'application/xml');if(!xml.querySelector('parsererror'))items=[...xml.querySelectorAll('item,entry')].map(e=>({title:e.querySelector('title')?.textContent,url:e.querySelector('link')?.getAttribute('href')||e.querySelector('link')?.textContent,published:e.querySelector('pubDate,published,updated')?.textContent}));}if(!items.length){const d=parseInertHTML(raw);items=[...d.querySelectorAll('a[href]')].map(a=>({title:(a.querySelector('h2,h3,h4')?.textContent||a.getAttribute('title')||a.textContent||a.querySelector('img')?.alt||'').trim(),url:a.getAttribute('href')}));}return rows(items.map(i=>{try{return {...i,url:new URL(i.url,address).href};}catch{return i;}}),source);}
 // Separate, bounded cache: no API key and no changes to study storage.
 const cacheKey='nihongo-pages-v1:'+((typeof location!=='undefined'?location.pathname:'').replace(/index\.html$/,'').replace(/\/$/,''))+':news-html-cache-v3';
 function cacheRead(key,ttl){try{const x=JSON.parse(localStorage.getItem(cacheKey)||'{}')[key];return x&&Date.now()-x.at>=0&&Date.now()-x.at<ttl?x.value:null;}catch{return null;}}
 function cacheWrite(key,value){try{const all=JSON.parse(localStorage.getItem(cacheKey)||'{}');all[key]={at:Date.now(),value};localStorage.setItem(cacheKey,JSON.stringify(Object.fromEntries(Object.entries(all).sort((a,b)=>b[1].at-a[1].at).slice(0,12))));}catch{}}

 const MAX_PAGES=12, MAX_TEXT=15000;
 // Fixed, public endpoint; no browser-side secret. Remove only the obsolete news settings.
 const WORKER_URL='https://nihongo-nhk.hnth1803.workers.dev';
 try { const oldKey='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':news-worker-v1'; localStorage.removeItem(oldKey); } catch {}
 async function workerFetch(path,query={},onStatus=()=>{},fetcher=fetch,timeout=25000){const url=new URL(path,WORKER_URL);for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);try{const res=await fetcher(url.href,{method:'GET',signal:ctl.signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});let j;try{j=await res.json();}catch{throw Error('Máy chủ nguồn tin không trả JSON.');}if(j.version!=='1.2.15')throw Error('Máy chủ nguồn tin chưa cập nhật v1.2.15.');if(res.status===429||res.status===503)throw Error(j.error||'Máy chủ nguồn tin đang bận. Thử lại sau.');if(!res.ok||j.ok!==true){const error=Error(j.error||'Worker HTTP '+res.status);if(res.status===502&&/^Nguồn trả HTTP (?:404|410);/.test(error.message))error.articleRejected=true;throw error;}return j;}catch(e){if(ctl.signal.aborted)throw Error('Worker quá thời gian chờ. Thử lại sau.');if(e instanceof TypeError)throw Error('Không kết nối được nguồn tin. Vui lòng thử lại sau hoặc liên hệ quản trị viên.');throw e;}finally{clearTimeout(timer);}}
 const health=()=>workerFetch('/health');
 function rejected(message){const e=Error(message);e.articleRejected=true;return e;}
 async function fetchPage(address,onStatus){const j=await workerFetch('/fetch',{url:address},onStatus);if(typeof j.html!=='string'||typeof j.url!=='string'||j.html.length>3500000)throw Error('Dữ liệu HTML từ Worker không hợp lệ.');return {text:j.html,url:j.url};}
 async function list(source,_cfg,onStatus=()=>{}){const s=SOURCES[source];if(!s)throw Error('Nguồn tin không hợp lệ.');const key='list:'+source,cached=cacheRead(key,30*60000);if(cached&&rows(cached.items,source).length)return {...cached,cached:true};let error='';for(const address of s.pages){try{onStatus('Cloudflare · Đang lấy danh sách '+s.name+'…');const r=await fetchPage(address,onStatus);if(sourceFor(r.url)!==source)throw Error('Nguồn tin chuyển hướng ngoài phạm vi.');const items=parseList(r.text,r.url,source);if(items.length){const result={items,method:'worker'};cacheWrite(key,result);return result;}}catch(e){error=e.message;if(/cấu hình|khóa|CORS|phiên bản|HTTP 401|HTTP 403|giới hạn tần suất|đang bận|chưa cập nhật|Không kết nối/i.test(error))break;}}throw Error(error||'Không tìm thấy danh sách tin hợp lệ.');}
 const NOISE='rt,rp,script,style,noscript,nav,header,footer,aside,button,form,figure,figcaption,iframe,video,audio,svg,template,[hidden],[aria-hidden="true"],[role="navigation"],[role="complementary"],[class*="related" i],[class*="recommend" i],[class*="breadcrumb" i],[class*="ranking" i],[class*="share-button" i],[class*="pagination" i],[class*="pager" i],[class*="paging" i],[class*="carousel" i],[class*="gallery" i],[class*="slider" i],[style*="display:none" i],[style*="display: none" i]';
 const BODIES=['[itemprop="articleBody"]','#js-article-body','#article-body','.article-body','.article-body__content','.article-body-content','.article-body-text','.articleBody','.article__body','.article_body','.article-detail-body','.article-detail__body','.article-text','.article__text','.article-contents','.article-content','.article_content','[data-testid="article-body"]'];
 const BLOCK=/^(P|DIV|SECTION|ARTICLE|MAIN|H[1-6]|LI|BLOCKQUOTE|DD|DT|TD|TH|UL|OL|TABLE|TR|DL)$/;
 // Normalize formatting only; never rewrite punctuation, kana, or duplicate paragraphs.
 const clean=t=>String(t||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.replace(/[\t\u00a0 ]+/g,' ').trim()).filter(Boolean).join('\n');
 function nodeText(root){const copy=root.cloneNode(true);copy.querySelectorAll(NOISE).forEach(x=>x.remove());const out=[];function walk(n){if(n.nodeType===3){out.push(n.nodeValue.replace(/[\t\r\n\f ]+/g,' '));return;}if(n.nodeType!==1&&n.nodeType!==11)return;if(n.tagName==='BR'){out.push('\n');return;}const block=BLOCK.test(n.tagName||'');if(block)out.push('\n');for(const ch of n.childNodes)walk(ch);if(block)out.push('\n');}walk(copy);return clean(out.join(''));}
 const compact=t=>String(t||'').replace(/\s+/g,'');
 function pageNumber(address){const u=new URL(address);const n=u.searchParams.get('page');if(n===null)return 1;if(!/^\d{1,3}$/.test(n)||Number(n)<1)throw Error('Số trang không hợp lệ.');return Number(n);}
 // TBS's public article entry is a teaser. Its actual first page is display=1.
 function isDisplayFirst(u){return sourceFor(u.href)==='tbs'&&u.searchParams.getAll('display').length===1&&u.searchParams.get('display')==='1'&&[...u.searchParams.keys()].every(k=>k==='display');}
 function articlePage(base,n){const u=new URL(base);u.search='';if(n>1)u.searchParams.set('page',String(n));else if(sourceFor(u.href)==='tbs')u.searchParams.set('display','1');return u.href;}
 function restricted(d){let no=false;function visit(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(visit);return;}if(x.isAccessibleForFree===false||x.isAccessibleForFree==='false')no=true;Object.values(x).forEach(visit);}d.querySelectorAll('script[type="application/ld+json"]').forEach(e=>{try{visit(JSON.parse(e.textContent));}catch{}});return no||!!d.querySelector('[data-news-restricted], [class*="paywall" i]:not([hidden]),[class*="subscription-wall" i]:not([hidden])');}
 // A read-more label is navigation only if its href is an actual subsequent page of this article.
 const PAGE_LABEL=/^(?:続きを読む|続き(?:を読む)?|次へ|次のページ(?:へ)?|次ページ(?:へ)?|次を読む|次へ進む|Next(?: page)?)(?:[\s　›»＞>：:（(【\[0-9０-９]|$)/i;
 function forwardPage(a,address,base,number){try{const u=new URL(a.getAttribute('href'),address);return articleLink(u.href)===base&&u.searchParams.has('page')&&pageNumber(u.href)>number;}catch{return false;}}
 const PAGER='[class*="pagination" i],[class*="pager" i],[class*="paging" i],[aria-label*="pagination" i],[aria-label*="ページ送り"]';
 const UNRELATED='header,footer,aside,[class*="related" i],[class*="recommend" i],[class*="ranking" i],[class*="breadcrumb" i],[class*="carousel" i],[class*="gallery" i],[class*="slider" i],[hidden],[aria-hidden="true"]';
 const relNext=a=>String(a.getAttribute('rel')||'').toLowerCase().split(/\s+/).includes('next');
 function isPagerLabel(a){return PAGE_LABEL.test(clean(a.textContent||''))||relNext(a);}
 function pageError(number,a,reason){const label=clean(a.textContent||'').slice(0,60)||a.getAttribute('rel')||'(không có nhãn)';const href=String(a.getAttribute('href')||'').slice(0,180);return Error('Trang '+number+': '+reason+' [nhãn: '+label+'; href: '+href+'].');}

 // FNN publisher profiles and other-article cards are not story prose.
 // Work on the detached DOM before selecting/merging article body candidates.
 function pruneFnnExtras(d,address,base){
  const profileUrl=a=>{try{const u=new URL(a.getAttribute('href'),address);return sourceFor(u.href)==='fnn'&&/^\/list\/author\/[^/]+\/?$/.test(u.pathname);}catch{return false;}};
  const otherUrl=a=>{try{const u=new URL(a.getAttribute('href'),address);const b=articleLink(u.href,'fnn');return b&&b!==base;}catch{return false;}};
  const anchors=el=>[...(el.matches('a[href]')?[el]:[]),...el.querySelectorAll('a[href]')];
  const metadata=el=>(el.id||'')+' '+(el.getAttribute('class')||'');
  const moduleName=/(?:^|[\s_-])(?:author|reporter|writer|publisher|station)[_-]+(?:profile|box|info|card|articles?|list|description|bio|detail|introduction)(?:$|[\s_-])|(?:^|[\s_-])(?:profile|bio)[_-]+(?:author|reporter|writer|publisher|station)(?:$|[\s_-])/i;
  const relatedName=/(?:^|[\s_-])(?:author|reporter|writer|publisher|station)[_-]+(?:other[_-]+)?(?:articles?|list)(?:$|[\s_-])/i;
  const relatedHeading=t=>/^[^。！？\n]{1,65}の(?:他|ほか|その他)の記事$/.test(clean(t));
  const protectedBlock=el=>el.matches('h1,article,main,body,html')||!!el.querySelector('h1,[data-news-restricted],[class*="paywall" i],[class*="subscription-wall" i]')||/会員登録して続きを読む|ログインして続きを読む|この記事は有料|購読して続きを読む/.test(clean(el.textContent))||anchors(el).some(a=>{try{const u=new URL(a.getAttribute('href'),address);return articleLink(u.href)===base&&(u.searchParams.has('page')||isPagerLabel(a));}catch{return false;}})||[...el.querySelectorAll('a,button,[role="button"]')].some(a=>/^(?:続きを読む|続き(?:を読む)?)(?:[\s　›»＞>：:（(【\[0-9０-９]|$)/.test(clean(a.textContent)));
  const profileKey=a=>new URL(a.getAttribute('href'),address).pathname.replace(/\/$/,'');
  const bylines=new Map();
  for(const a of d.querySelectorAll('a[href]'))if(profileUrl(a)){const t=clean(a.textContent);if(t&&t.length<=24&&!/[。！？\n]/.test(t)){const k=profileKey(a);if(!bylines.has(k)||t.length<bylines.get(k).length)bylines.set(k,t);}}
  // A profile link wrapping multiple blocks (name and bio) is the pattern
  // exposed by FNN article pages. A simple inline author link is not enough.
  for(const a of [...d.querySelectorAll('a[href]')]){
   if(!d.contains(a)||!profileUrl(a)||protectedBlock(a))continue;
   const blockTexts=[...a.querySelectorAll('p,div,span,dd,dt,h2,h3,h4')].filter(e=>!e.querySelector('p,div,span,dd,dt,h2,h3,h4')).map(e=>clean(e.textContent)).filter(Boolean);
   const label=bylines.get(profileKey(a)),text=clean(a.textContent);
   const namedBio=label&&text.startsWith(label)&&text.length>=label.length+20&&/(?:発信|お届け|紹介|配信|伝え)(?:します|しています|していきます)[。！]?$/u.test(text);
   if(moduleName.test(metadata(a))||namedBio||(blockTexts.length>=2&&blockTexts.some(t=>t.length>=12)&&text.length>=20))a.remove();
  }
  // Named publisher/profile modules: preserve any nested story body or access
  // control. Match explicit module names, not arbitrary text or station names.
  for(const el of [...d.querySelectorAll('[class],[id]')]){
   if(!d.contains(el)||!moduleName.test(metadata(el))||protectedBlock(el)||el.querySelector(BODIES.join(',')))continue;
   if(relatedName.test(metadata(el))){if(anchors(el).some(otherUrl)&&!el.matches(BODIES.join(',')))el.remove();}
   else if(!anchors(el).some(otherUrl)&&(!el.matches(BODIES.join(','))||anchors(el).some(profileUrl)))el.remove();
  }
  // Other-article list: require a standalone heading plus links to other FNN
  // articles. Climb only as far as a self-contained card module, not story text.
  const headings=[...d.querySelectorAll('h2,h3,h4,h5,h6,div,p,span,strong,[role="heading"]')].filter(e=>relatedHeading(e.textContent)&&![...e.children].some(c=>relatedHeading(c.textContent)));
  for(const h of headings){
   if(!d.contains(h))continue;
   for(let box=h.parentElement;box;box=box.parentElement){
    if(protectedBlock(box)||box.matches(BODIES.join(','))||box.querySelector(BODIES.join(',')))break;
    if(!anchors(box).some(otherUrl))continue;
    const check=box.cloneNode(true);
    // The residual text must contain only module labels, not independent prose.
    for(const a of check.querySelectorAll('a[href]'))if(otherUrl(a)||profileUrl(a))a.remove();
    for(const e of [...check.querySelectorAll('h2,h3,h4,h5,h6,div,p,span,strong,[role="heading"]')])if(relatedHeading(e.textContent))e.remove();
    const rest=clean(check.textContent);
    if(!rest||/^(?:一覧ページへ|一覧へ|もっと見る|記事一覧)(?:[\s　›»＞>→]*)$/.test(rest))box.remove();
    break;
   }
  }
 }

 // FNN can expose several body fragments or duplicate desktop/mobile variants.
 // Resolve only using source DOM evidence; never pick the longest unrelated block.
 function fnnBody(d,roots,selector,number){
  const detail=(rs)=>rs.map(x=>({tag:x.tagName,id:x.id||'',className:x.getAttribute('class')||'',chars:compact(nodeText(x)).length})).map(x=>x.tag+(x.id?'#'+x.id:'')+(x.className?'.'+x.className.trim().replace(/\s+/g,'.'):'')+' ('+x.chars+' ký tự)').join('; ').slice(0,500);
  const fail=rs=>{throw Error('FNN trang '+number+': có nhiều vùng thân bài chưa xác minh được ['+selector+': '+detail(rs)+'].');};
  const usable=roots.filter(x=>!x.closest(UNRELATED)&&!x.closest('[style*="display:none" i],[style*="display: none" i]'));
  if(!usable.length||usable.length>50)fail(roots.slice(0,50));
  // If the headline belongs to a semantic article, ignore body candidates in other articles.
  const headline=d.querySelector('h1'),scope=headline?.closest('article,[itemtype*="NewsArticle" i],[itemtype*="schema.org/Article" i]');
  const inScope=scope?usable.filter(x=>scope.contains(x)):[];
  const selected=inScope.length?inScope:usable;
  // Keep empty candidates with a genuine read-more/access control: never hide a gate.
  const records=selected.map(el=>({el,text:compact(nodeText(el))}));
  const nonempty=records.filter(x=>x.text);
  if(records.some(x=>!x.text&&x.el.querySelector('a,button,[role="button"]')))fail(selected);
  if(!nonempty.length)fail(selected);
  if(nonempty.length===1)return nonempty[0].el;
  // Identical variants: keep one only if the first preserves all continuation links
  // and access controls appearing in the duplicates.
  const controls=el=>[...el.querySelectorAll('a[href],button,[role="button"]')].filter(a=>!a.closest(UNRELATED)&&(isPagerLabel(a)||/会員登録|ログイン|購読|有料/.test(clean(a.textContent))||(/(?:[?&]page=)/.test(a.getAttribute('href')||'')))).map(a=>[clean(a.textContent),a.getAttribute('href')||'',a.getAttribute('rel')||''].join('|'));
  const sameControls=(a,b)=>controls(b).every(x=>controls(a).includes(x));
  const full=nonempty.find(a=>nonempty.every(b=>a.text===b.text&&sameControls(a.el,b.el)));
  if(full)return full.el;
  // For genuinely split blocks, require one common article-content container,
  // complete non-overlapping fragments, and exact agreement with its visible text.
  // Do not deduplicate legitimate repeated prose inside one article.
  const els=nonempty.map(x=>x.el);
  const articleScopes=new Set(els.map(el=>el.closest('article,[itemtype*="NewsArticle" i],[itemtype*="schema.org/Article" i]')).filter(Boolean));
  if(articleScopes.size>1)fail(selected);
  let parent=els[0].parentElement;
  while(parent&&!els.every(el=>parent.contains(el)))parent=parent.parentElement;
  const semantic=parent&&(parent.matches('article,[itemprop="articleBody"],'+BODIES.join(','))||parent.closest('article,[itemtype*="NewsArticle" i],[itemtype*="schema.org/Article" i]')||/article|story|news.?body/i.test((parent.id||'')+' '+(parent.getAttribute('class')||'')));
  if(semantic&&!parent.matches('main,body,html')&&!parent.closest(UNRELATED)&&(!scope||scope.contains(parent))){
   const texts=nonempty.map(x=>x.text);
   const overlap=texts.some((x,i)=>texts.some((y,j)=>i!==j&&(x.includes(y)||y.includes(x)||(x.length>=20&&y.length>=20&&x.includes(y.slice(0,20))&&y.includes(x.slice(-20))))));
   if(!overlap&&compact(nodeText(parent))===texts.join('')&&selected.every(x=>parent.contains(x)))return parent;
  }
  fail(selected);
 }
 // Description equality alone is not proof of a teaser. FNN may expose an entire
 // short article in metadata. Only trust visible body markup with corroborating evidence.
 function fnnSummarySupported(d,body,root,address,c,number){
  const headline=d.querySelector('h1'),scope=headline?.closest('article,[itemtype*="NewsArticle" i],[itemtype*="schema.org/Article" i]');
  const explicit=body.matches('[itemprop="articleBody"]')&&!body.closest(UNRELATED);
  const paragraphs=[...root.querySelectorAll('p')].filter(p=>!p.closest(NOISE)&&compact(nodeText(p)).length>=10&&/[。！？]/.test(nodeText(p)));
  if(!explicit||!paragraphs.length)return false;
  // Verified page links are handled by the full article loader; no text is invented.
  if([...body.querySelectorAll('a[href]'),...[...d.querySelectorAll(PAGER)].flatMap(el=>[...el.querySelectorAll('a[href]')]),...d.querySelectorAll('link[rel="next"][href]')].some(a=>!a.closest(UNRELATED)&&forwardPage(a,address,articleLink(address),number)))return true;
  if(scope&&scope.contains(body)&&paragraphs.length>=2)return true;
  // Corroborate the visible body against articleBody metadata only when it identifies
  // this exact source article. Metadata is never used as the imported text.
  let match=false;const base=articleLink(address);
  function visit(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(visit);return;}const types=Array.isArray(x['@type'])?x['@type']:[x['@type']];
   if(types.some(t=>typeof t==='string'&&/(?:^|\/)(?:NewsArticle|Article|ReportageNewsArticle)$/.test(t))&&typeof x.articleBody==='string'&&compact(x.articleBody)===c){
    const ids=[x.url,x['@id'],typeof x.mainEntityOfPage==='string'?x.mainEntityOfPage:x.mainEntityOfPage?.['@id']];
    if(ids.some(v=>{try{return typeof v==='string'&&articleLink(new URL(v,address).href)===base;}catch{return false;}}))match=true;
   }Object.values(x).forEach(visit);
  }
  d.querySelectorAll('script[type="application/ld+json"]').forEach(e=>{try{visit(JSON.parse(e.textContent));}catch{}});return match;
 }
 function extractPage(raw,address){const d=parseInertHTML(raw),base=articleLink(address),number=pageNumber(address);if(!base)throw Error('URL bài không hợp lệ.');if(restricted(d))throw Error('Nguồn giới hạn truy cập. Không lấy nội dung.');const title=clean(d.querySelector('h1')?.textContent||d.querySelector('meta[property="og:title"]')?.content||'');if(!title)throw Error('Không tìm được tiêu đề bài.');const canonical=d.querySelector('link[rel="canonical"]')?.getAttribute('href');if(canonical&&articleLink(new URL(canonical,address).href)!==base)throw Error('Canonical không khớp bài đang lấy.');
  if(sourceFor(address)==='fnn')pruneFnnExtras(d,address,base);
  // Identify the article body before interpreting navigation. Unrelated news links
  // and site-wide rel=next metadata are not pagination of this article.
  let roots=[],selector='';for(const sel of BODIES){const r=[...d.querySelectorAll(sel)].filter(x=>!x.closest('[hidden],[aria-hidden="true"],aside,nav,footer,header'));if(r.length){roots=r.filter(x=>!r.some(y=>x!==y&&y.contains(x)));selector=sel;break;}}
  if(!roots.length)throw Error('Không nhận diện được vùng thân bài HTML. Mở bài gốc và dán văn bản.');
  if(sourceFor(address)==='fnn'&&roots.length>1)roots=[fnnBody(d,roots,selector,number)];
  if(roots.length!==1)throw Error('Có nhiều vùng thân bài; chưa xác định được nguyên văn.');
  const body=roots[0],pages=new Set([number]);
  const links=[...d.querySelectorAll('a[href],link[rel][href]')];
  const sameArticlePage=a=>{try{const u=new URL(a.getAttribute('href'),address);return articleLink(u.href)===base&&(u.searchParams.has('page')||isDisplayFirst(u));}catch{return false;}};
  const pagers=[...d.querySelectorAll(PAGER)].filter(el=>!el.closest(UNRELATED)&&(body.contains(el)||[...el.querySelectorAll('a[href]')].some(sameArticlePage)));
  for(const a of links){
    if(a.closest(UNRELATED))continue;
    let u;try{u=new URL(a.getAttribute('href'),address);}catch{continue;}
    const same=articleLink(u.href)===base, label=clean(a.textContent||''), next=isPagerLabel(a);
    const inBody=body.contains(a), inPager=pagers.some(el=>el.contains(a));
    const explicitContinue=/^(?:続きを読む|続き(?:を読む)?)(?:[\s　›»＞>：:（(【\[0-9０-９]|$)/.test(label);
    // Ignore next-article, menu and carousel links; only explicit continuation
    // in the body or a confirmed article pager can raise ambiguity for other URLs.
    if(!same){if((inPager&&next)||(inBody&&explicitContinue))throw pageError(number,a,'Liên kết đọc tiếp không khớp bài gốc');continue;}
    if(isDisplayFirst(u)){
      pages.add(1);
      if(next&&(inPager||(inBody&&explicitContinue)))throw pageError(number,a,'Nút đọc tiếp quay về trang 1');
    }else if(u.searchParams.has('page')){
      let target;try{if(u.searchParams.getAll('page').length!==1||[...u.searchParams.keys()].some(k=>k!=='page'))throw Error();target=pageNumber(u.href);}catch{throw pageError(number,a,'Số trang không hợp lệ');}
      pages.add(target);
      if(next&&target<=number&&(inBody||inPager)&&explicitContinue)throw pageError(number,a,'Nút đọc tiếp không trỏ đến trang sau');
    }else if(next&&(inPager||(inBody&&explicitContinue))) {
      // A plain return-to-first-page or same-page anchor outside the article pager
      // is not evidence of another page. Real unresolvable read-more still fails.
      throw pageError(number,a,'Nút phân trang không có tham số page xác minh được');
    }else if(relNext(a)&&a.tagName==='LINK'){
      throw pageError(number,a,'Metadata trang tiếp theo không có số trang xác minh được');
    }
  }
  for(const el of pagers){const t=clean(el.textContent);for(const m of t.matchAll(/(?:^|\s)(\d{1,2})\s*(?:ページ)?\s*\/\s*(\d{1,2})(?:ページ)?(?:\s|$)/g)){if(Number(m[1])===number)pages.add(Number(m[2]));}}
  const root=roots[0].cloneNode(true);
  // Only remove recognized navigation links with verified next-page URLs. Never discard arbitrary prose.
  for(const a of root.querySelectorAll('a[href]'))if(isPagerLabel(a)&&forwardPage(a,address,base,number))a.remove();
  // Check access prompts before dropping ordinary navigation/noise; do not bypass a paywall.
  for(const el of root.querySelectorAll('a,button,[role="button"]')){if(el.closest(UNRELATED))continue;const label=clean(el.textContent);if(/会員登録して続きを読む|ログインして続きを読む|この記事は有料|購読して続きを読む/.test(label))throw Error('Trang '+number+': có yêu cầu đăng nhập/đăng ký để đọc tiếp.');if(PAGE_LABEL.test(label)&&/続きを読む|続き/.test(label))throw Error('Trang '+number+': nút đọc tiếp chưa có liên kết phân trang xác minh được.');}
  const lines=nodeText(root).split('\n').filter(Boolean);const text=lines.join('\n\n'),c=compact(text);if(!/[\u3040-\u30ff\u3400-\u9fff]/.test(c)||c.length<25||!/[。！？]/.test(c))throw Error('Trang '+number+': thân bài trống hoặc quá ngắn để xác nhận.');
  if(/(?:…|\.\.\.)$/.test(c))throw Error('Trang '+number+': thân bài kết thúc bằng dấu ba chấm, chưa xác nhận được nội dung đầy đủ (đã phát hiện '+Math.max(...pages)+' trang).');
  if(/会員登録して続きを読む|ログインして続きを読む|この記事は有料|購読して続きを読む/.test(text)||lines.some(x=>/^(?:続きを読む|続き(?:を読む)?)(?:[\s　›»＞>]*|[。！!]?)$/.test(x)))throw Error('Trang '+number+': phát hiện lời nhắc đọc tiếp chưa xác minh được hoặc giới hạn truy cập.');
  const summary=compact(d.querySelector('meta[name="description"]')?.content||d.querySelector('meta[property="og:description"]')?.content||'');if(summary&&summary===c&&!(sourceFor(address)==='fnn'&&fnnSummarySupported(d,body,root,address,c,number)))throw Error('Nội dung trùng phần mô tả tóm tắt; chưa xác nhận được thân bài.');
  return {title,text,paragraphs:lines.length,pages:[...pages],selector};}
 async function article(address,_cfg,onStatus=()=>{},loader=fetchPage){const base=articleLink(address),source=sourceFor(base);if(!base)throw Error('Chỉ hỗ trợ bài FNN/TBS hợp lệ.');const found=new Set([1]),done=new Map();let title='';for(let n=1;n<=Math.max(...found);n++){if(Math.max(...found)>MAX_PAGES)throw rejected('Bài vượt '+MAX_PAGES+' trang; hãy nhập thủ công. Không tự cắt nội dung.');onStatus('Cloudflare · Đang tải trang '+n+' / '+Math.max(...found)+' (số trang đã phát hiện)…');const r=await loader(articlePage(base,n),onStatus);if(articleLink(r.url)!==base||pageNumber(r.url)!==n||(source==='tbs'&&n===1&&!isDisplayFirst(new URL(r.url))))throw rejected('Trang '+n+' chuyển hướng hoặc không khớp bài gốc.');let a;try{a=extractPage(r.text,r.url);}catch(e){throw rejected(e.message||'Không xác nhận được thân bài.');}if(!title)title=a.title;else if(compact(a.title)!==compact(title))throw rejected('Tiêu đề trang '+n+' không khớp trang đầu.');if([...done.values()].some(x=>compact(x.text)===compact(a.text)))throw rejected('Trang '+n+' bị trùng toàn bộ nội dung; chưa xác nhận đủ bài.');const prev=done.get(n-1);if(prev){const tail=prev.text.split('\n\n').at(-1),head=a.text.split('\n\n')[0];if(compact(tail).length>=20&&compact(tail)===compact(head))throw rejected('Trang '+n+' lặp đoạn cuối trang trước; cần đối chiếu bài gốc.');}for(const x of a.pages)found.add(x);done.set(n,a);}
  const text=[...done.values()].map(x=>x.text).join('\n\n');if(text.length>MAX_TEXT)throw rejected('Toàn bài vượt 15.000 ký tự. Không cắt tự động; hãy chia bài thủ công.');return {url:base,source,title,text,method:'worker',pagesLoaded:done.size,pagesDetected:Math.max(...found),paragraphs:[...done.values()].reduce((n,x)=>n+x.paragraphs,0),checkedAt:new Date().toISOString()};}
 // Random FNN: try distinct candidate articles only after article-specific rejection.
 // Never retry a service/network/rate-limit failure or write a partial article.
 async function randomFnn(items,excluded=[],onStatus=()=>{},current=()=>true,load=article,random=Math.random){
  const skip=new Set(excluded.map(u=>articleLink(u,'fnn')).filter(Boolean));
  const pool=rows(items,'fnn').filter(x=>!skip.has(x.url));
  const max=Math.min(5,pool.length),started=Date.now();let count=0,last='';
  if(!max)throw Error('Không còn bài FNN khác trong danh sách hiện tại.');
  while(count<max&&current()){
   if(count&&Date.now()-started>=60000)break;
   const item=pool.splice(Math.min(pool.length-1,Math.floor(random()*pool.length)),1)[0];count++;
   onStatus('FNN · Thử bài '+count+'/'+max+' · '+item.title);
   try{const a=await load(item.url,null,msg=>{if(current())onStatus('FNN · Bài '+count+'/'+max+' · '+msg);});if(!current())return null;return a;}
   catch(e){if(!current())return null;if(!e.articleRejected)throw e;last=e.message;onStatus('FNN · Bỏ qua bài '+count+'/'+max+' · '+last);}
  }
  if(!current())return null;
  throw Error('Đã thử '+count+' bài FNN nhưng chưa xác nhận được thân bài. Lý do cuối: '+last);
 }
 function cleanRubyClipboard(html){if(!html||!/<(?:rt|rp)(?:\s|>)/i.test(html))return '';const d=parseInertHTML(html);if(!d.querySelector('ruby rt,ruby rp'))return '';return nodeText(d);}
 return {SOURCES,sourceFor,articleLink,historyLink,rows,pick,list,article,randomFnn,cleanRubyClipboard,parseList,extractPage,WORKER_URL,health,workerFetch,pageNumber,articlePage};
})();
if(typeof module!=='undefined')module.exports=News;
