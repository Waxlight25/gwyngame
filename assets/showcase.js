const rail=document.querySelector('.switcher');
if(rail){
 const picks=[...rail.children], slides=[...document.querySelectorAll('.scene')];
 rail.setAttribute('role','tablist');
 function select(n,move=false){
   if(n<0)n=0;
   slides.forEach((slide,i)=>{
     slide.hidden=n!==i;
     picks[i].setAttribute('aria-selected',n===i);
     picks[i].tabIndex=i===n?0:-1;
   });
   if(move){
     picks[n].focus({preventScroll:true});
     history.replaceState(null,'','#'+slides[n].id);
   }
 }
 picks.forEach((a,i)=>{
   a.setAttribute('role','tab');
   slides[i].setAttribute('role','tabpanel');
   const dust=slides[i].querySelector('.embers');
   for(let j=0;j<26;j++){
     const dot=document.createElement('i');
     dot.style.cssText='left:'+(40+Math.random()*58)+'%;top:'+(45+Math.random()*55)+'%;animation-delay:'+Math.random()*1.3+'s';
     dust.append(dot);
   }
   a.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();select(i,true)}});
   a.addEventListener('keydown',e=>{
     const key={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2,' ':i}[e.key];
     if(Number.isInteger(key)){e.preventDefault();select(key,true)}
   });
 });
 const sync=()=>select(slides.findIndex(a=>'#'+a.id===location.hash));
 sync();window.addEventListener('hashchange',sync);
 const stage=rail.parentElement;
 let start;
 stage.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 stage.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>Math.max(55,Math.abs(dy)*2))select((slides.findIndex(s=>!s.hidden)+(dx>0?2:1))%3,true);
  start=null;
 },{passive:true});
 document.body.classList.add('enhanced');
}else{
 const links=[...document.querySelectorAll('.toc a')];
 const progress=document.createElement('div');
 progress.className='reading';document.body.append(progress);
 let queued=false;
 function update(){
   queued=false;
   const current=links.filter(a=>document.getElementById(a.hash.slice(1))?.getBoundingClientRect().top<innerHeight*.36).pop();
   for(const a of links)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
}
