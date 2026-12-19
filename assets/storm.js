(() => {
  'use strict';
  const profiles = {
    base:{name:'Base', cap:5, bonus:.6, damage:120, targets:6, slow:45, duration:1.5, timeout:6},
    rapid:{name:'Rapid Discharge', cap:3, bonus:.6, damage:72, targets:4, slow:30, duration:1, timeout:6},
    over:{name:'Overcharge', cap:10, bonus:.8, damage:300, targets:12, slow:45, duration:1.5, timeout:6},
    sustained:{name:'Sustained Current', cap:10, bonus:.8, damage:0, targets:0, slow:0, duration:0, timeout:4}
  };
  const model = (cap, damage, rate, bonus, sustained, spell) => {
    if(![cap,damage,rate,bonus,spell].every(Number.isFinite)||cap<1||rate<=0) return null;
    const meanBonus = sustained ? cap*bonus : bonus*(cap-1)/2;
    const lightning = sustained ? 0 : damage*rate/cap;
    return { interval:cap/rate, lightning, meanBonus, total:spell*rate*(1+meanBonus/100)+lightning };
  };
  const points = [[57,211],[148,178],[204,129],[264,166],[299,93],[354,126],[411,68],[456,100],[506,45],[547,98],[490,145],[548,178],[465,205]];
  const $ = id=>document.getElementById(id);
  const arena=$('arena-svg');
  if(!arena) return;
  const meter=$('charge-meter');
  const variant=$('variant');
  const targetInput=$('target-count');
  const field = (id,min,max,fallback) => {
    const input=$(id);
    const value=input.valueAsNumber;
    return Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
  };
  const outputs=['cap','damage','rate','bonus','spell'];
  const svg=(name,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',name);
    Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));
    return node;
  };
  let state;
  const targetCount = () => Math.trunc(field('target-count',0,12,0));
  const current=()=>profiles[variant.value];
  const percent=n=>Number(n.toFixed(2))+'%';
  const stat=(id,val)=>$(id).textContent=val;
  const timeNow=()=>performance.now()/1000;
  const active=() => state.charges>0;
  function renderTime(now){
    const remaining=active()?Math.max(0,current().timeout-(now-state.last)):0;
    stat('timeout',remaining.toFixed(1)+' s');
    if(active()&&remaining===0){
      state.charges=0;
      stat('event','Charge timer expired.');
      render();
    }
  }
  function render(){
    const p=current();
    stat('charges',state.charges+' / '+p.cap);
    stat('casts',state.casts);
    stat('discharges',state.discharges);
    meter.setAttribute('aria-label',state.charges+' of '+p.cap+' charges');
    const cells=Array.from({length:p.cap},(_,i)=>{
      const cell=document.createElement('span');
      cell.className=i<state.charges?'charge on':'charge';
      cell.setAttribute('aria-hidden','true');
      return cell;
    });
    meter.replaceChildren(...cells);
    stat('ready',state.charges===p.cap?(p.targets?'Ready to discharge':'At full power'):'');
    $('arena-targets').querySelectorAll('circle').forEach((node,i)=>node.style.opacity=i<targetCount()?'1':'.16');
  }
  function clearFlash(){
    $('arcs').replaceChildren();
    $('arena-targets').querySelectorAll('.hit').forEach(node=>node.classList.remove('hit'));
  }
  function discharge(){
    const p=current();
    const n=Math.min(p.targets,targetCount());
    if(state.charges<p.cap || n===0) return false;
    state.charges=0;
    state.discharges++;
    clearFlash();
    const targets=$('arena-targets').querySelectorAll('circle');
    for(let i=0;i<n;i++){
      const [a,b]=points[i], [c,d]=points[i+1];
      const x=(a+c)/2, y=(b+d)/2;
      const bolt=svg('path',{d:`M ${a} ${b} L ${x-11} ${y+6} L ${x+4} ${y-7} L ${x+13} ${y+3} L ${c} ${d}`,class:'bolt fire'});
      const delay=.08+(n>1?.27*i/(n-1):0);
      bolt.style.setProperty('--wait',delay+'s');
      $('arcs').append(bolt);
      targets[i].style.setProperty('--wait',delay+'s');
      targets[i].classList.add('hit');
    }
    stat('event',`Discharge hits ${n} ${n===1?'target':'targets'}. First hit ${p.damage}% Magic ATK. Slow ${p.slow}% for ${p.duration} s.`);
    return true;
  }
  function act(){
    const now=timeNow();
    renderTime(now);
    const p=current();
    const bonus=state.charges*p.bonus;
    state.casts++;
    state.last=now;
    state.charges=Math.min(p.cap,state.charges+1);
    stat('cast-bonus',percent(bonus));
    if(!discharge()){
      stat('event', state.charges===p.cap ?
        (p.targets?'Full charge held until a valid target appears.':'Full charge held while casts continue.') :
        'Successful cast. One charge gained.');
    }
    render();renderTime(now);
  }
  function updateTargets(){
    renderTime(timeNow());
    if(targetCount()===0)clearFlash();
    discharge();render();
  }
  function reset(){
    state={charges:0,casts:0,discharges:0,last:0};
    clearFlash();render();stat('cast-bonus','0%');stat('timeout','0.0 s');
    stat('event','Ready for a qualifying cast.');
  }
  let preset='base';
  function calculate(){
    for(const id of outputs){
      $(id+'-range').value=$(id).value;
    }
    if(outputs.some(id=>!$(id).disabled && (!$(id).value || !$(id).validity.valid))){
      for(const id of ['frequency','lightning','bonus','total'])stat('calc-'+id,'—');
      stat('calc-assumption','Check the numeric limits or reset this preset.');
      return;
    }
    const n=Math.trunc(field('cap',1,20,5)), d=field('damage',0,1000,120);
    const r=field('rate',.1,12,2), b=field('bonus',0,10,.6), s=field('spell',0,1000,100);
    const sustained=preset==='sustained'; 
    const p=profiles[preset];
    const x=model(n,d,r,b,sustained,s);
    stat('calc-frequency',`${x.interval.toFixed(2)} s`);
    stat('calc-lightning',x.lightning.toFixed(1)+'% ATK/s');
    stat('calc-bonus',percent(x.meanBonus));
    stat('calc-total',x.total.toFixed(1)+'% ATK/s');
    stat('mean-label',sustained?'Full-stack bonus':'Mean cast bonus');
    stat('calc-label',sustained?'To reach cap':'Cycle length');
    stat('calc-assumption',1/r>=p.timeout ? 'This cast gap reaches the inactivity timeout. The sustained-fight results assume no expiries and are unattainable at this cast rate.' :
      (sustained?'Steady state after reaching cap. The opening ramp is excluded.':'One target is always available. Other chain hits and slow do not contribute to this estimate.'));
  }
  function configure(){
    const p=current();
    document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.mode===variant.value));
    setPreset(variant.value);
    reset();calculate();
    stat('variant-context',`${p.cap} charges · ${p.timeout} s inactivity · ${p.targets?p.targets+' targets max':'no discharge'}`);
  }
  points.slice(1).forEach(([cx,cy],i)=>{
    const c=svg('circle',{cx,cy,r:11,fill:'#506581',stroke:'#a5bad4','stroke-width':1.5,class:'enemy'});
    c.append(svg('title',{}));c.firstChild.textContent='Target '+(i+1);$('arena-targets').append(c);
  });
  variant.addEventListener('change',configure);
  $('cast').addEventListener('click',act);
  $('reset').addEventListener('click',reset);
  targetInput.addEventListener('input',updateTargets);
  outputs.forEach(id=>$(id).addEventListener('input',calculate));
  function setPreset(key){
    preset=key;
    const p=profiles[key];
    document.querySelectorAll('[data-preset]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.preset===key));
    $('cap').value=p.cap;
    $('damage').value=p.damage;
    $('bonus').value=p.bonus;
    $('rate').value=2;
    $('spell').value=100;
    $('damage').disabled=$('damage-range').disabled=!p.targets;
    calculate();
  }
  for(const id of outputs){
    const input=$(id);
    const slider=input.cloneNode();
    slider.id=id+'-range';
    slider.type='range';
    slider.setAttribute('aria-label',input.labels[0].textContent);
    slider.oninput=()=>{input.value=slider.value; calculate();};
    input.after(slider);
  }
  $('calc-reset').onclick=()=>setPreset(preset);
  document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
    variant.value=btn.dataset.mode;
    configure();
  });
  document.querySelectorAll('[data-preset]').forEach(btn=>btn.onclick=()=>setPreset(btn.dataset.preset));
  $('motion').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('motion').onchange=()=>document.body.classList.toggle('quiet',$('motion').checked);
  $('motion').onchange();
  let stack=0;
  function cycle(message){
    if(stack===5 && $('valid').checked){
      stack=0;
      message+=' · Discharge';
    }
    stat('cycle',message+' · '+stack+' / 5 · Next spell +'+percent(stack*.6));
  }
  $('step').onclick=()=>{
    const used=percent(stack*.6);
    stack=Math.min(5,stack+1);
    cycle('Spell +'+used);
  };
  $('again').onclick=()=>{stack=0;cycle('Start');};
  $('valid').onchange=()=>cycle('Target updated');
  configure();
  setInterval(()=>renderTime(timeNow()),100);
})();