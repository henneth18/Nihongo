(()=>{'use strict';
 const button=document.getElementById('backToTop');
 if(!button)return;
 const threshold=120;
 let framePending=false;
 const getScrollY=()=>Math.max(window.scrollY||0,window.pageYOffset||0,document.documentElement.scrollTop||0,document.body.scrollTop||0);
 const update=()=>{button.hidden=getScrollY()<=threshold;button.tabIndex=button.hidden?-1:0;};
 const onScroll=()=>{
   if(framePending)return;
   framePending=true;
   window.requestAnimationFrame(()=>{update();framePending=false;});
 };
 button.addEventListener('click',()=>{
   button.blur();
   const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});
 });
 window.addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('resize',onScroll,{passive:true});
 update();
})();
