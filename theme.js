/* Independent custom theme. No learning state is modified. */
(()=>{'use strict';
 const key='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':theme';
 const customKey=key+':custom-v2',oldKey=key+':palette-v1';
 const root=document.documentElement;
 const valid=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const hex=v=>'#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
 const mix=(a,b,t)=>hex(rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t));
 const lum=c=>rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const best=bg=>contrast('#ffffff',bg)>contrast('#000000',bg)?'#ffffff':'#000000';
 const defaults=mode=>mode==='dark'?{bg:'#141b19',paper:'#202b27',ink:'#e4eee8',accent:'#28684f'}:{bg:'#f6f7f3',paper:'#ffffff',ink:'#202c28',accent:'#27654f'};
 let normal='light',active=false,colors=null,eclipse=null;
 try{if(localStorage.getItem(key)==='dark')normal='dark';const data=JSON.parse(localStorage.getItem(customKey)||'null');if(data&&['bg','paper','ink','accent'].every(k=>valid(data.colors?.[k]))){colors=data.colors;active=data.active===true;}else{const old=localStorage.getItem(oldKey);if(valid(old)){const d=normal==='dark';colors={bg:mix(d?'#14171b':'#f7f7f7',old,d?.12:.045),paper:mix(d?'#22262b':'#ffffff',old,d?.14:.025),ink:d?mix('#f3f5f7',old,.07):mix('#20242a',old,.12),accent:old};active=true;}}}catch{}
 const fields=['bg','paper','ink','accent'];
 const props=['bg','paper','ink','muted','green','dark','line','sage','accent','custom-soft','custom-action','custom-action-ink','custom-hover','custom-hover-ink','custom-ruby','custom-hero','custom-hero-end','custom-danger','custom-danger-bg','custom-danger-ink','custom-danger-line','custom-scheme'];
 function save(){try{localStorage.setItem(key,normal);if(colors)localStorage.setItem(customKey,JSON.stringify({active,colors}));localStorage.removeItem(oldKey);}catch{}}
 // Blend with a neutral of the surface's brightness, not another hue.
 // This preserves the selected text hue while producing less prominent shades.
 function shade(ink,surface,amount,min=4.5){const gray=hex(Array(3).fill(Math.round(rgb(surface).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0))));for(let i=100;i>=0;i--){const c=mix(ink,gray,amount*i/100);if(contrast(c,surface)>=min)return c;}return ink;}
 const readable=(c,bg)=>contrast(c,bg)>=4.5?c:best(bg);
 function render(){
   root.dataset.theme=active?'custom':normal;
   if(active){const {bg,paper,ink,accent}=colors;
     const sage=mix(paper,accent,.13),soft=mix(paper,bg,.35),hero=mix(paper,accent,.10),heroEnd=mix(paper,accent,.20),hover=mix(accent,best(accent)==='#ffffff'?'#000000':'#ffffff',.12);
     const danger=lum(paper)<.35?'#ffb1ac':'#a53b38',dangerBg=mix(paper,danger,.12),dangerAction='#a53b38';
     const values={bg,paper,ink,muted:shade(ink,paper,.33),green:ink,dark:ink,line:mix(paper,ink,.24),sage,accent,'custom-soft':soft,'custom-action':accent,'custom-action-ink':readable(ink,accent),'custom-hover':hover,'custom-hover-ink':readable(ink,hover),'custom-ruby':shade(ink,soft,.18),'custom-hero':hero,'custom-hero-end':heroEnd,'custom-danger':readable(danger,paper),'custom-danger-bg':dangerBg,'custom-danger-ink':readable('#ffffff',dangerAction),'custom-danger-line':mix(paper,danger,.55),'custom-scheme':lum(bg)<.35?'dark':'light'};
     for(const [k,v] of Object.entries(values))root.style.setProperty('--'+k,v);
   }else props.forEach(k=>root.style.removeProperty('--'+k));
   const toggle=document.getElementById('themeToggle');if(!toggle)return;
   toggle.hidden=active;toggle.title=normal==='dark'?'Bật chế độ sáng':'Bật chế độ tối';if(eclipse)eclipse.sync(normal==='dark');else toggle.setAttribute('aria-checked',String(normal==='dark'));
   document.getElementById('paletteToggle').setAttribute('data-active',String(active));
   const c=colors||defaults(normal);for(const k of fields){document.getElementById('custom-'+k).value=c[k];document.getElementById('hex-'+k).textContent=c[k].toUpperCase();}
   document.getElementById('paletteMode').textContent=active?'Đang dùng giao diện tùy chỉnh':'Đang dùng giao diện '+(normal==='dark'?'tối':'sáng');
   document.getElementById('paletteApply').hidden=active;document.getElementById('paletteExit').hidden=!active;
   const warning=document.getElementById('paletteWarning');warning.hidden=!active||[c.bg,c.paper,mix(c.paper,c.accent,.13),mix(c.paper,c.accent,.20)].every(s=>contrast(c.ink,s)>=4.5);
 }
 function apply(){colors=colors||defaults(normal);active=true;save();render();}
 render();document.addEventListener('DOMContentLoaded',()=>{render();if(active)save();const toggle=document.getElementById('paletteToggle'),panel=document.getElementById('palettePanel');
 function show(open,focus=false){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(focus)toggle.focus();}
 toggle.addEventListener('click',()=>show(panel.hidden));document.getElementById('paletteClose').addEventListener('click',()=>show(false,true));
 for(const k of fields){const input=document.getElementById('custom-'+k);const update=()=>{if(!valid(input.value))return;colors={...(colors||defaults(normal)),[k]:input.value};apply();};input.addEventListener('input',update);input.addEventListener('change',update);}
 document.getElementById('paletteApply').addEventListener('click',apply);
 document.getElementById('paletteExit').addEventListener('click',()=>{active=false;save();render();});
 document.getElementById('paletteReset').addEventListener('click',()=>{colors=defaults(normal);apply();});
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))show(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();show(false,true);}});
 // Nút nhật thực (eclipse.js): lưu lựa chọn ngay khi đổi, còn giao diện đổi đúng lúc trời tối hoặc sáng
 if(typeof Eclipse==='object')eclipse=Eclipse.mount(document.getElementById('themeToggle'),{dark:()=>normal==='dark',store(d){normal=d?'dark':'light';save();},show(d){if(active)return;if(d===(normal==='dark')){const e=eclipse;eclipse=null;render();eclipse=e;}else root.dataset.theme=d?'dark':'light';}});
 else document.getElementById('themeToggle').addEventListener('click',()=>{if(active)return;normal=normal==='dark'?'light':'dark';save();render();});
 });
})();
