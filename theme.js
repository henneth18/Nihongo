/* Theme preference is independent of progress, API and library data. */
(()=>{'use strict';
 const key='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':theme';
 let theme='light';try{if(localStorage.getItem(key)==='dark')theme='dark';}catch{}

 const paletteKey=key+':palette-v1';
 const valid=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
 let color=null;try{const saved=localStorage.getItem(paletteKey);if(valid(saved))color=saved.toLowerCase();}catch{}
 const root=document.documentElement;
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
 const lum=c=>rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 function readable(c,bg,target,ratio=4.5){for(let i=0;i<=100;i++){const x=mix(c,target,i/100);if(contrast(x,bg)>=ratio)return x;}return target;}
 const props=['bg','paper','ink','muted','green','dark','line','sage','palette-action','palette-hover','palette-hero-end','palette-soft','palette-focus','palette-ruby'];
 function renderPalette(){
   if(!color){delete root.dataset.palette;props.forEach(k=>root.style.removeProperty('--'+k));}
   else{
     root.dataset.palette='custom';const dark=theme==='dark';
     const bg=mix(dark?'#14171b':'#f7f7f7',color,dark?.12:.045),paper=mix(dark?'#22262b':'#ffffff',color,dark?.14:.025);
     const sage=mix(paper,color,dark?.25:.12),soft=mix(paper,bg,.55);
     const green=readable(color,sage,dark?'#ffffff':'#000000',5);
     const action=readable(color,'#ffffff','#000000',5),hover=mix(action,'#000000',.16);
     const ink=dark?mix('#f3f5f7',color,.07):mix('#20242a',color,.12);
     const muted=readable(mix(ink,paper,.35),paper,dark?'#ffffff':'#000000',4.5);
     const values={bg,paper,ink,muted,green,dark:readable(green,sage,dark?'#ffffff':'#000000',6),line:mix(paper,color,dark?.36:.20),sage,'palette-action':action,'palette-hover':hover,'palette-hero-end':action,'palette-soft':soft,'palette-focus':green,'palette-ruby':readable(green,soft,dark?'#ffffff':'#000000',4.5)};
     for(const [k,v] of Object.entries(values))root.style.setProperty('--'+k,v);
   }
   const input=document.getElementById('paletteCustom');if(!input)return;
   input.value=color||'#27654f';document.getElementById('paletteHex').textContent=(color||'#27654f').toUpperCase();
   document.querySelectorAll('.palette-swatch').forEach(b=>b.setAttribute('aria-pressed',String(color===b.dataset.color)));
 }
 function setColor(c){if(c!==null&&!valid(c))return;color=c===null?null:c.toLowerCase();try{if(color)localStorage.setItem(paletteKey,color);else localStorage.removeItem(paletteKey);}catch{}renderPalette();}

 function render(){renderPalette();document.documentElement.dataset.theme=theme;const b=document.getElementById('themeToggle');if(!b)return;const dark=theme==='dark';b.setAttribute('aria-pressed',String(dark));b.setAttribute('aria-label',dark?'Bật chế độ sáng':'Bật chế độ tối');document.getElementById('themeIcon').textContent=dark?'☀':'☾';document.getElementById('themeLabel').textContent=dark?'Chế độ sáng':'Chế độ tối';}
 render();document.addEventListener('DOMContentLoaded',()=>{render();const toggle=document.getElementById('paletteToggle'),panel=document.getElementById('palettePanel');
 function show(open,focus=false){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(focus)toggle.focus();}
 toggle.addEventListener('click',()=>show(panel.hidden));
 document.getElementById('paletteClose').addEventListener('click',()=>show(false,true));
 document.querySelectorAll('.palette-swatch').forEach(b=>b.addEventListener('click',()=>setColor(b.dataset.color)));
 const custom=document.getElementById('paletteCustom');custom.addEventListener('input',()=>setColor(custom.value));custom.addEventListener('change',()=>setColor(custom.value));
 document.getElementById('paletteReset').addEventListener('click',()=>setColor(null));
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))show(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();show(false,true);}});
 document.getElementById('themeToggle').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';render();try{localStorage.setItem(key,theme);}catch{}});});
})();
