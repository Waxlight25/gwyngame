const el = id => document.getElementById(id);
function refresh() {
  if (el('family')) {
    const capacity = Number(el('family').value);
    el('fighters').max = capacity;
    const healthy = Number(el('fighters').value);
    const chance = 10*healthy < 9*capacity ? 0 : Math.max(0, 10 + Math.floor((10*healthy - 9*capacity)*20/capacity));
    el('health').value = healthy+' / '+capacity;
    const state = healthy*2 >= capacity ? 'Dangerous band' : 'Roaming band';
    el('chance').textContent = state + ' · ' + (!chance ? 'Below promotion threshold' :
      el('due').checked ? 'Eligible · '+chance+'% promotion chance' : 'Eligible · check pending');
    const fields = ['defenders','relief','walls','superiority','supplied','strength'].map(el);
    if (fields.some(f => !f.validity.valid || (!f.value && f.id!=='strength'))) {
      el('headcount').textContent = el('attack-strength').textContent = '—';
      el('verdict').textContent = 'Check highlighted fields and enter all required counts.';
      return;
    }
    const [d,r,w,p,n,strength] = fields.map(f=>f.valueAsNumber);
    const pressure = (100+10*w)*p;
    const min = Math.max(40,Math.ceil((d+r)*pressure/10000));
    el('headcount').textContent = min.toLocaleString('en-US')+' healthy attackers';
    el('attack-strength').textContent = pressure/100+'% of defence';
    el('verdict').textContent = (n>=min?'Headcount met':'Short by '+(min-n))+' · Strength '+
      (Number.isNaN(strength)?'unknown':strength>=pressure/100?'met':'insufficient');
  } else {
    const option = el('material').selectedOptions[0].dataset;
    const l = +option.low, u = +option.high, rank = +el('rank-percent').value;
    const scaled = (u-l)*(rank/100)**1.35;
    const t = l + (scaled%1===.5 ? 2*Math.round((scaled-1)/2) : Math.round(scaled));
    el('rank-value').value = rank+'%';
    el('tier-result').textContent = 'T'+t+' within T'+l+'–T'+u;
    Array.from(el('tiers').children).forEach((cell,i)=>{
      const k=i+1;
      cell.className=k===t?'chosen':k>=l&&k<=u?'possible':'';
      if(k===t) el('power').textContent=cell.dataset.power;
    });
    el('live').innerHTML = l+' + round('+ (u-l)+' × '+rank/100+'<sup>1.35</sup>) = '+t;
  }
}
if (el('family')) {
  el('strength').step='any';
  el('wound').onclick=()=>{ el('fighters').value-=7; refresh(); };
  el('restore').onclick=()=>{
    el('family').value=120;
    el('fighters').value=114;
    el('due').checked=true;
    refresh();
  };
} else {
  el('rank-reset').onclick=()=>{
    el('material').value='cloth';
    el('rank-percent').value=50;
    refresh();
  };
}
document.addEventListener('input',refresh);
refresh();

if (el('job')) {
  const box = el('job').closest('.commission');
  function offer() {
    const kind=el('job').value, sites=kind==='sites', boss=kind==='boss', single=kind==='single';
    const specific=single||boss||kind==='named';
    el('quantity').hidden=specific;
    el('crew').hidden=!specific;
    el('crew').querySelector('span').textContent=single?'Defenders':'Healthy fighters';
    el('domain').hidden=sites||single||boss;
    const options=el('amount');
    if (sites && options.length===2) options.add(new Option('2','2'),0);
    if (!sites && options.length===3) options.remove(0);
    const n=Number(options.value), sea=!el('domain').hidden&&el('waters').value==='sea';
    const h=el('roster').valueAsNumber;
    if (specific && (!Number.isFinite(h)||!el('roster').validity.valid)) {
      el('purse').textContent='Enter 1–9,999';
      el('term').textContent=el('detail').textContent='';
      return;
    }
    let gold=n*(kind==='danger'?6200:2500)+(n-3)*400, days=10+n*3;
    const extra=sea||sites?3:2;
    let note='Up to '+(n-1)*extra+' extra days · +'+extra+' per '+(sites?'site cleared':'qualifying victory')+'.';
    if(sites){gold=5200*n+800*(n-1); days=12+4*n;}
    if(kind==='named'){gold=1800+65*Math.min(h,180);days=sea?18:14;note='One marked party · payment stops growing at 180 healthy fighters.';}
    if(single){gold=1200+160*Math.min(55,Math.floor(Math.sqrt(12*h)));days=20;note='One occupied site · the reward is capped at 10,000 denars.';}
    if(boss){gold=Math.min(40000,Math.max(5000,250*Math.round(80*Math.sqrt(h/380))));days=30;note='+10 renown · rounded to the nearest 250 denars.';}
    el('purse').textContent=Math.floor(gold*(sea?1.5:1)).toLocaleString('en-US')+' denars';
    el('term').textContent=days+' days';
    el('detail').textContent=(sea?'Sea rate ×1.5 · ':'')+note;
  }
  box.addEventListener('input',offer);
  offer();
}
