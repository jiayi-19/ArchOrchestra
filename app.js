'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

function theme(mode) {
  root.dataset.theme = mode;
  $('#theme').setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
theme(root.dataset.theme || 'light');
$('#theme').onclick = () => {
  theme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('ao-theme', root.dataset.theme); } catch {}
};

const menu = $('.menu'), nav = $('#nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  menu.innerHTML = open ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
}
menu.onclick = e => { e.stopPropagation(); toggleMenu(!nav.classList.contains('open')); };
document.addEventListener('click', () => { if(nav.classList.contains('open')) toggleMenu(false); });
document.addEventListener('keydown', e => { if(e.key==='Escape' && nav.classList.contains('open')) {toggleMenu(false);menu.focus();} });
const links=all('nav a');
function updateNav() {
  const current = links.filter(a=>$(a.hash).getBoundingClientRect().top < 185).pop();
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight-4;
  for(const a of links) {
    if(a === (bottom ? links.at(-1) : current)) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',updateNav,{passive:true});
addEventListener('resize',updateNav);

function motion(on) {
  if (on) root.classList.add('animated');
  root.classList.toggle('moving', on);
  const b = $('#motion');
  b.title = on ? 'Pause diagram animation' : 'Play diagram animation';
  b.setAttribute('aria-label',b.title);
  b.innerHTML = on ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3L20 12 6 21Z"/></svg>';
}
motion(!reduce.matches);
$('#motion').onclick = () => motion(!root.classList.contains('moving'));

const illustrations = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('appeared');
      illustrations.unobserve(entry.target);
    }
  }
}, {threshold:0.46});
all('.evidence').forEach(e => illustrations.observe(e));

new IntersectionObserver(([entry]) => {
  root.classList.toggle('away', !entry.isIntersecting);
}, {rootMargin:'-61px 0px 0px'}).observe($('.scope'));

const trace = [
  {bytes:['P₁','P₂','W'], end:[19,35,36], note:'The original decoder reads one byte per cycle. It issues the multiply-accumulate (MAC) in cycle 3.'},
  {bytes:['P₁ + P₂','W'], end:[35,36], note:'DE Loop 1 fuses two padding bytes. The weight still needs a second cycle.'},
  {bytes:['P₁ + P₂ + W'], end:[36], note:'DE Loop 2 combines both padding bytes with the weight. The MAC issues in cycle 1.'}
];
function decoder(i) {
  const t=trace[i];
  all('[data-step]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  $('#cycles').innerHTML=[0,1,2].map(k=>{
    const state=k===t.bytes.length-1?'issued':k<t.bytes.length?'idle':'unused';
    const note=state==='issued'?'MAC issued':state==='idle'?'MAC idle':'Saved';
    const info=t.bytes[k] ? 'Row '+(t.end[k-1] || 3)+' → '+t.end[k] : '';
    return '<div class="'+state+'"><small>Cycle '+(k+1)+'</small><b>'+(t.bytes[k] || '—')+'</b><span>'+info+'</span><strong>'+note+'</strong></div>';
  }).join('');
  $('#trace-note').textContent=t.note;
}
decoder(0);
const slides=all('.scene'), chapters=all('.chapters button');
let selected=0, playing=false, progress=0, last=0, raf=0;
function viewSlide(i) {
  selected=i;progress=0;
  slides.forEach((s,k)=>{ s.hidden=k!==i; chapters[k].setAttribute('aria-pressed',String(k===i)); });
  $('.chapters').style.setProperty('--progress','0%');
  if(i===1) decoder(0);
}
function tick(t) {
  if(!playing)return;
  if(last) progress += t-last;
  last=t;
  if(selected===1) {
    const step=Math.min(2,Math.floor(progress/3333));
    if(all('[data-step]')[step].getAttribute('aria-pressed')!=='true') decoder(step);
  }
  if(progress>=10000){
    if(selected===slides.length-1){setPlaying(false);return;}
    viewSlide(selected+1);
  }
  $('.chapters').style.setProperty('--progress',(progress/100)+'%');
  raf=requestAnimationFrame(tick);
}
function setPlaying(on) {
  cancelAnimationFrame(raf);
  if(on && progress>=10000) viewSlide(0);
  playing=on; last=0;
  $('#play').innerHTML=on?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3L20 12 6 21Z"/></svg>';
  $('#play').setAttribute('aria-label',on?'Pause examples':'Play examples');
  $('.deck').classList.toggle('playing',on);
  if(on)raf=requestAnimationFrame(tick);
}
$('#play').onclick = () => {
  if (!playing) {
    const deck = $('.deck');
    const rect = deck.getBoundingClientRect();
    if (rect.top < 60 || rect.bottom > innerHeight)
      deck.scrollIntoView({block:'start', behavior:reduce.matches?'instant':'smooth'});
  }
  setPlaying(!playing);
};
function choose(i) {setPlaying(false);viewSlide(i);}
chapters.forEach((btn,i)=>{
  btn.onclick=()=>choose(i);
  btn.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const k=e.key==='Home'?0:e.key==='End'?chapters.length-1:(i+(e.key==='ArrowRight'?1:-1)+chapters.length)%chapters.length;
    choose(k);chapters[k].focus();
  };
});
function focusFilm(e){
  e.preventDefault();
  if(location.hash!=='#film')history.pushState(null,'','#film');
  const rect=$('.deck').getBoundingClientRect();
  const top=$('#film').getBoundingClientRect().top;
  const shift=Math.max(top-60,Math.min(rect.top-76,rect.bottom-innerHeight+30));
  window.scrollBy({top:shift,behavior:reduce.matches?'instant':'smooth'});
}
all('[data-chapter]').forEach(a=>a.onclick=e=>{choose(Number(a.dataset.chapter));focusFilm(e)});
all('[data-step]').forEach((b,i)=>b.onclick=()=>{setPlaying(false);decoder(i)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false)});
reduce.addEventListener('change',()=>{if(reduce.matches){motion(false);setPlaying(false)}});
new IntersectionObserver(es=>{
  if(es[0].isIntersecting) return;
  if(playing && es[0].boundingClientRect.bottom<=65)setPlaying(false);
}).observe($('.deck'));

const data = {
  "rows": [
    {
      "name": "CGSA",
      "track": "Compute",
      "work": "AlexNet conv",
      "scope": "PE arithmetic, grouping",
      "score": [
        62.6,
        39.5,
        19.0,
        78.5,
        61.8
      ],
      "share": [
        3.0,
        0.0,
        0.0,
        25.0,
        96.0
      ]
    },
    {
      "name": "Cnvlutin",
      "track": "Compute",
      "work": "AlexNet conv",
      "scope": "zero-skipping issue",
      "score": [
        85.7,
        90.3,
        null,
        89.1,
        84.7
      ],
      "share": [
        "<1",
        0.0,
        null,
        40.0,
        0.0
      ]
    },
    {
      "name": "Envision",
      "track": "Compute",
      "work": "LeNet-5 conv",
      "scope": "packed arithmetic array",
      "score": [
        67.0,
        60.3,
        52.5,
        83.9,
        71.2
      ],
      "share": [
        26.0,
        37.0,
        0.0,
        21.0,
        87.0
      ]
    },
    {
      "name": "Gemmini",
      "track": "Compute",
      "work": "MobileNetV2",
      "scope": "systolic execution path",
      "score": [
        7.4,
        1.0,
        4.0,
        30.4,
        23.6
      ],
      "share": [
        0.0,
        100.0,
        -1.0,
        90.0,
        100.0
      ]
    },
    {
      "name": "MPRA",
      "track": "Compute",
      "work": "AlexNet conv",
      "scope": "arithmetic, weight routing",
      "score": [
        52.6,
        30.2,
        29.0,
        75.6,
        70.2
      ],
      "share": [
        20.0,
        0.0,
        0.0,
        44.0,
        0.0
      ]
    },
    {
      "name": "Cambricon-X",
      "track": "Memory",
      "work": "Cifar10-quick",
      "scope": "index matching, operand feed",
      "score": [
        91.0,
        84.1,
        77.0,
        95.8,
        95.9
      ],
      "share": [
        51.0,
        63.0,
        9.0,
        86.0,
        87.0
      ]
    },
    {
      "name": "EIE",
      "track": "Memory",
      "work": "AlexNet FC6",
      "scope": "pointer refill, resident layers",
      "score": [
        51.5,
        46.2,
        20.0,
        14.0,
        50.0
      ],
      "share": [
        77.0,
        78.0,
        30.0,
        49.0,
        83.0
      ]
    },
    {
      "name": "LLM decoder",
      "track": "Memory",
      "work": "LLaMA2-7B",
      "scope": "input stream delivery",
      "score": [
        4.2,
        1.2,
        null,
        9.4,
        7.8
      ],
      "share": [
        100.0,
        0.0,
        null,
        17.0,
        18.0
      ]
    },
    {
      "name": "NullHop",
      "track": "Memory",
      "work": "Giga1Net",
      "scope": "input decoding, prefetch",
      "score": [
        71.2,
        58.2,
        44.7,
        73.7,
        77.9
      ],
      "share": [
        1.0,
        0.0,
        0.0,
        5.0,
        0.0
      ]
    },
    {
      "name": "Precision2D",
      "track": "Memory",
      "work": "AlexNet conv, pool",
      "scope": "packet cache, codec control",
      "score": [
        67.4,
        52.4,
        null,
        82.7,
        79.4
      ],
      "share": [
        44.0,
        40.0,
        null,
        47.0,
        93.0
      ]
    },
    {
      "name": "ShiDianNao",
      "track": "Memory",
      "work": "ConvNN",
      "scope": "tile and filter delivery",
      "score": [
        37.2,
        36.9,
        26.0,
        62.8,
        56.4
      ],
      "share": [
        78.0,
        78.0,
        0.0,
        13.0,
        31.0
      ]
    },
    {
      "name": "TPU",
      "track": "Memory",
      "work": "MLP layer",
      "scope": "weight and host transfers",
      "score": [
        83.2,
        59.8,
        69.3,
        68.0,
        47.3
      ],
      "share": [
        59.0,
        5.0,
        0.0,
        0.0,
        100.0
      ]
    },
    {
      "name": "DaDianNao",
      "track": "Network",
      "work": "FC and conv layers",
      "scope": "broadcast, gather, scheduling",
      "score": [
        28.6,
        55.4,
        null,
        71.4,
        37.6
      ],
      "share": [
        27.0,
        10.0,
        null,
        33.0,
        99.0
      ]
    },
    {
      "name": "Eyeriss",
      "track": "Network",
      "work": "AlexNet CONV5",
      "scope": "multicast, output collection",
      "score": [
        46.5,
        41.6,
        null,
        73.5,
        72.7
      ],
      "share": [
        52.0,
        0.0,
        null,
        41.0,
        24.0
      ]
    },
    {
      "name": "Eyeriss v2",
      "track": "Network",
      "work": "MobileNet",
      "scope": "operand delivery in the mesh",
      "score": [
        60.9,
        61.2,
        63.9,
        83.9,
        83.0
      ],
      "share": [
        17.0,
        12.0,
        0.0,
        50.0,
        99.0
      ]
    },
    {
      "name": "SCNN",
      "track": "Network",
      "work": "AlexNet conv",
      "scope": "scatter, halo exchange, gather",
      "score": [
        71.0,
        null,
        13.3,
        89.5,
        89.5
      ],
      "share": [
        -5.0,
        null,
        98.0,
        31.0,
        31.0
      ]
    },
    {
      "name": "STM DCNN SoC",
      "track": "Network",
      "work": "AlexNet conv",
      "scope": "multicast and DMA streams",
      "score": [
        29.9,
        29.9,
        27.5,
        34.4,
        56.7
      ],
      "share": [
        43.0,
        43.0,
        0.0,
        36.0,
        43.0
      ]
    },
    {
      "name": "DNPU",
      "track": "Integrated",
      "work": "AlexNet",
      "scope": "compute and data delivery",
      "score": [
        66.1,
        41.9,
        42.9,
        79.8,
        77.0
      ],
      "share": [
        9.0,
        12.0,
        0.0,
        26.0,
        28.0
      ]
    },
    {
      "name": "MPNA",
      "track": "Integrated",
      "work": "AlexNet",
      "scope": "compute, buffers, delivery",
      "score": [
        43.9,
        35.8,
        12.4,
        48.7,
        38.0
      ],
      "share": [
        29.0,
        35.0,
        0.0,
        4.0,
        51.0
      ]
    }
  ],
  "totals": [
    60.8,
    50.1,
    31.8,
    73.7,
    69.7
  ],
  "share": [
    34.0,
    26.0,
    9.0,
    38.0,
    65.0
  ]
};
const names=['ArchOrchestra','Codex','OpenEvolve','ArchOrchestra','Claude Code'];
const models={
 gpt:{ids:[0,1,2],win:15,gain:'21.4',note:'<b>Cambricon-X.</b> ArchOrchestra tried two and four activation selectors per processing element. Four minimized cycles, but two achieved the lowest ADP. The resulting design beat Codex by 6.9 percentage points.'},
 claude:{ids:[3,4],win:14,gain:'5.7',note:'<b>Envision.</b> Claude Code’s design left eight of the 16 columns idle on narrow outputs. ArchOrchestra split the input feed across two rows, keeping all 16 columns active.'}
};
let model='gpt', track='All', metric='score', expanded=false;
const active=(attr,v)=>all('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===v)));
const fmt=(v,m='score')=>v===null?'<span class="noresult" aria-label="No valid design">—</span>':v==='<1'?'&lt;1%':v.toFixed(m==='score'?1:0).replace('-','−')+'%';
function updateModel(id){
 model=id;
 active('model',model);
 const {ids,win,gain}=models[model];
 const other=names[ids[1]];
 $('#bars').innerHTML=ids.map(k=>'<div class="bar"><span>'+names[k]+'</span><div class="meter"><i style="width:'+data.totals[k]+'%"></i></div><strong>'+fmt(data.totals[k])+'</strong></div>').join('');
 $('#gain').textContent='+'+gain+'%';
 $('#wins').innerHTML='relative to '+other+'<br><b>Higher scores on '+win+' of 19 tasks</b>';
 updateTable();
}
function insight(){
 const comparison=models[model];
 if(metric==='share'&&track==='All'){
  return '<b>Structural changes.</b> Across all 19 tasks, structural changes accounted for '+data.share[comparison.ids[0]]+'% of ArchOrchestra’s total logarithmic ADP gain on the target workloads, compared with '+data.share[comparison.ids[1]]+'% for '+names[comparison.ids[1]]+'.';
 }
 if(track==='All')return comparison.note;
 if(track==='Network'&&model==='claude')return '<b>Eyeriss v2.</b> ArchOrchestra and Claude Code scored 83.9% and 83.0%, respectively. Structural changes accounted for 50% of ArchOrchestra’s gain and 99% of Claude Code’s.';
 if(track==='Network')return '<b>SCNN.</b> ArchOrchestra scored 71.0% even though structural changes had a negative contribution. Codex did not produce a valid design.';
 if(track==='Compute'&&model==='claude')return comparison.note;
 if(track==='Compute')return '<b>Cnvlutin.</b> ArchOrchestra scored 85.7% and Codex scored 90.3%. Structural changes accounted for less than 1% of ArchOrchestra’s gain and 0% of Codex’s.';
 if(track==='Memory'&&model==='gpt')return comparison.note;
 if(track==='Memory')return '<b>Cambricon-X.</b> The two designs achieved nearly identical scores. Structural changes accounted for 86% of ArchOrchestra’s gain and 87% of Claude Code’s.';
 if(model==='gpt')return '<b>DNPU.</b> ArchOrchestra scored 66.1%, compared with 41.9% for Codex. Structural changes accounted for 9% of ArchOrchestra’s gain on the target workload.';
 return '<b>MPNA.</b> ArchOrchestra scored 48.7% compared with 38.0% for Claude Code. Structural changes accounted for 4% and 51% of their respective gains.';
}
function updateTable(){
 $('#note').innerHTML=insight();
 const ids=models[model].ids;
 const filtered=data.rows.filter(r=>track==='All'||r.track===track);
 const view=expanded?filtered:filtered.slice(0,6);
 active('track',track);
 $('#metric-hint').textContent=metric==='score'?'Select a task to see its workload and editable region.':'Share of the target workload’s logarithmic gain due to structural changes. Negative values mean these changes increased ADP.';
 $('#labels').innerHTML='<tr><th scope="col">Accelerator</th><th scope="col" class="trackcol">Track</th>'+ids.map((k,i)=>'<th scope="col" class="'+(i===0?'ours':'')+'">'+names[k].replace('ArchOrchestra','Arch<wbr>Orchestra').replace('OpenEvolve','Open<wbr>Evolve')+'</th>').join('')+'</tr>';
 $('#tasks').innerHTML=view.map(r=>{
 const n=data.rows.indexOf(r);
 const cells=ids.map((k,i)=>{
  const v=r[metric][k];
  const score=v===null?0:v==='<1'?0.5:Math.abs(v);
  return '<td class="'+(i===0?'ours':'')+'"><div class="cell"><i class="'+(v<0?'negative':'')+'" style="width:'+score+'%"></i><span>'+fmt(v,metric)+'</span></div></td>';
 }).join('');
 return '<tr><th scope="row"><button class="task" aria-expanded="false" aria-controls="sub'+n+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'+r.name+'</button></th><td class="trackcol">'+r.track+'</td>'+cells+'</tr><tr id="sub'+n+'" hidden class="subrow"><td colspan="'+(ids.length+2)+'"><b>'+r.track+' track</b><span><b>Workload</b> '+r.work+'</span><span><b>Editable region</b> '+r.scope+'</span></td></tr>';
 }).join('');
 $('#count').textContent=view.length+' of '+filtered.length+' tasks';
 const more=$('#expand');
 more.hidden=filtered.length<=6;
 more.setAttribute('aria-expanded',String(expanded));
 more.innerHTML=expanded?'Show fewer <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V3m-7 7 7-7 7 7"/></svg>':'Show all '+filtered.length+' tasks <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>';
}
all('[data-model]').forEach(b=>b.onclick=()=>updateModel(b.dataset.model));
all('[data-go]').forEach(b=>b.addEventListener('click',()=>updateModel(b.dataset.go)));
all('[data-track]').forEach(b=>b.onclick=()=>{track=b.dataset.track;expanded=true;updateTable()});
$('#metric').onchange=e=>{metric=e.target.value;updateTable()};
$('#tasks').onclick=e=>{
 const b=e.target.closest('.task');
 if(!b)return;
 const row=document.getElementById(b.getAttribute('aria-controls'));
 row.hidden=!row.hidden;b.setAttribute('aria-expanded',String(!row.hidden));
};
$('#expand').onclick=()=>{expanded=!expanded;updateTable();if(!expanded) $('.controls').scrollIntoView({block:'start'})};
updateModel('gpt');
let timer;
$('#copy').onclick=async()=>{
 const btn=$('#copy'),bib=$('#bibtex');
 const select=()=>{const r=document.createRange();r.selectNodeContents(bib);window.getSelection().removeAllRanges();window.getSelection().addRange(r)};
 let ok=false;
 try{await navigator.clipboard.writeText(bib.textContent);ok=true}catch(e){
 select();try{ok=document.execCommand('copy')}catch(e){}if(ok)window.getSelection().removeAllRanges();
 }
 btn.innerHTML=ok?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 12 6 6L21 6"/></svg> Copied':'Select and copy below';
 clearTimeout(timer);timer=setTimeout(()=>{btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V10a2 2 0 0 1 1-2ZM15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></svg> Copy BibTeX'},2300);
};


function handleLink(){
  if(location.hash==='#cite') $('#cite').open=true;
  if(location.hash==='#abstract') $('#abstract').open=true;
  if(location.hash==='#walk'){choose(1);$('.deck').scrollIntoView();}
  if(location.hash==='#tracks')$('.controls').scrollIntoView();
}
addEventListener('hashchange',handleLink);
handleLink();updateNav();
