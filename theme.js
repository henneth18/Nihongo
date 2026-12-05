/* Theme preference is independent of progress, API and library data. */
(()=>{'use strict';
 const key='nihongo-pages-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+':theme';
 let theme='light';try{if(localStorage.getItem(key)==='dark')theme='dark';}catch{}
 function render(){document.documentElement.dataset.theme=theme;const b=document.getElementById('themeToggle');if(!b)return;const dark=theme==='dark';b.setAttribute('aria-pressed',String(dark));b.setAttribute('aria-label',dark?'Bật chế độ sáng':'Bật chế độ tối');document.getElementById('themeIcon').textContent=dark?'☀':'☾';document.getElementById('themeLabel').textContent=dark?'Chế độ sáng':'Chế độ tối';}
 render();document.addEventListener('DOMContentLoaded',()=>{render();document.getElementById('themeToggle').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';render();try{localStorage.setItem(key,theme);}catch{}});});
})();
