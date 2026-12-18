(function(){
var D=document, G=window.TSVETKOV_DATA||{};
function show(k){
  D.querySelectorAll('.view').forEach(function(v){v.classList.toggle('on',v.id==='v-'+k)});
  D.querySelectorAll('.side a').forEach(function(a){a.classList.toggle('on',a.dataset.v===k)});
  if(k==='explorer') drawScatter();
  window.scrollTo(0,0);
}
D.querySelectorAll('.side a').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();history.replaceState(null,'','#'+a.dataset.v);show(a.dataset.v)})});
D.querySelectorAll('a[href^="#"]').forEach(function(a){if(!a.dataset.v)a.addEventListener('click',function(e){var k=a.getAttribute('href').slice(1);if(D.getElementById('v-'+k)){e.preventDefault();history.replaceState(null,'','#'+k);show(k)}})});
var tb=D.getElementById('thbtn');
if(tb) tb.addEventListener('click',function(){var h=D.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='dark'?'light':'dark');if(D.getElementById('v-explorer').classList.contains('on'))drawScatter()});

var mode='quad';
var modeBtns=D.querySelectorAll('[data-mode]');
modeBtns.forEach(function(b){b.addEventListener('click',function(){
  mode=b.dataset.mode;
  modeBtns.forEach(function(x){x.classList.toggle('on',x===b)});
  drawScatter();
})});

var COLS=['#94A3B8','#0072B2','#009E73','#D55E00'];
var QLAB=['Neutral / Other','ATAC Loss + G4 Loss','ATAC Gain + G4 Gain','ATAC Loss + G4 Gain (n=1,409)'];
var canvas=D.getElementById('sc-cv'), tip=D.getElementById('sc-tip');
var mapped=[];

function drawScatter(){
  if(!canvas||!G.pts) return;
  var ctx=canvas.getContext('2d'), dpr=window.devicePixelRatio||1;
  var W=canvas.clientWidth||720, H=420;
  canvas.width=W*dpr; canvas.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
  var dark=D.documentElement.getAttribute('data-theme')==='dark';
  ctx.fillStyle=dark?'#0F172A':'#FFFFFF'; ctx.fillRect(0,0,W,H);
  var pad={l:56,r:24,t:26,b:44}, pw=W-pad.l-pad.r, ph=H-pad.t-pad.b;
  var xMin,xMax,yMin,yMax,xl,yl,title;
  if(mode==='quad'){
    xMin=-0.45;xMax=0.35;yMin=-0.85;yMax=1.05;
    xl='ATAC-seq age slope (log2FC / ordinal step)'; yl='G4 CUT&Tag age slope (log2FC / step)';
    title='Baseline quadrant reproduction (1,409 ATAC-Loss + G4-Gain loci in vermilion)';
  } else if(mode==='cond'){
    xMin=-0.3;xMax=0.95;yMin=-0.4;yMax=1.05;
    xl='Unadjusted G4 age slope (n=8 donors)'; yl='ATAC-conditional G4 age slope (G4 ~ age + ATAC)';
    title='Accessibility-conditional survival: 97.2% (1,369/1,409) retain positive G4 age slope';
  } else {
    xMin=-0.6;xMax=0.95;yMin=-2.2;yMax=2.8;
    xl='ATAC-conditional aging G4 slope (n=8 donors)'; yl='Acute A24 DDX5 shRNA KD G4 log2FC';
    title='Acute DDX5 KD vs aging G4 concordance (rho = +0.231, OR = 2.30 in AL+GG)';
  }
  function sx(v){return pad.l+(v-xMin)/(xMax-xMin)*pw}
  function sy(v){return pad.t+ph-(v-yMin)/(yMax-yMin)*ph}

  ctx.strokeStyle=dark?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.10)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(sx(0),pad.t); ctx.lineTo(sx(0),pad.t+ph); ctx.moveTo(pad.l,sy(0)); ctx.lineTo(pad.l+pw,sy(0)); ctx.stroke();
  if(mode==='cond'){
    ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(sx(xMin),sy(xMin)); ctx.lineTo(sx(xMax),sy(xMax)); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.strokeStyle=dark?'#475569':'#94A3B8'; ctx.strokeRect(pad.l,pad.t,pw,ph);

  mapped=[];
  G.pts.forEach(function(p){
    var xv=(mode==='quad')?p[4]:(mode==='cond'?p[5]:p[6]);
    var yv=(mode==='quad')?p[5]:(mode==='cond'?p[6]:p[7]);
    if(xv<xMin||xv>xMax||yv<yMin||yv>yMax) return;
    var cx=sx(xv), cy=sy(yv);
    ctx.fillStyle=COLS[p[3]]; ctx.globalAlpha=(p[3]===3)?0.78:(p[3]===0?0.35:0.7);
    ctx.beginPath(); ctx.arc(cx,cy,(p[3]===3)?2.6:2.0,0,Math.PI*2); ctx.fill();
    mapped.push([cx,cy,p]);
  });
  ctx.globalAlpha=1;
  ctx.fillStyle=dark?'#E2E8F0':'#1E293B'; ctx.font='600 12px Inter,sans-serif'; ctx.fillText(title,pad.l,17);
  ctx.font='11px Inter,sans-serif'; ctx.fillStyle=dark?'#94A3B8':'#475569';
  ctx.fillText(xl,pad.l+pw/2-110,H-10);
  ctx.save(); ctx.translate(15,pad.t+ph/2+95); ctx.rotate(-Math.PI/2); ctx.fillText(yl,0,0); ctx.restore();
}

if(canvas&&tip){
  canvas.addEventListener('mousemove',function(e){
    var r=canvas.getBoundingClientRect(), mx=e.clientX-r.left, my=e.clientY-r.top, best=null, bd=64;
    for(var i=mapped.length-1;i>=0;i--){
      var dx=mapped[i][0]-mx, dy=mapped[i][1]-my, d2=dx*dx+dy*dy;
      if(d2<bd){bd=d2; best=mapped[i][2]}
    }
    if(best){
      tip.style.display='block';
      tip.innerHTML='<b>'+best[0]+'</b> ('+(best[1]||'Intergenic')+', '+best[2]+')<br>'+QLAB[best[3]]+' | ATAC: '+best[4]+' | G4: '+best[5]+' | Cond G4: '+best[6]+' | DDX5 KD G4: '+best[7]+' | G4Hunter: '+best[8]+(best[9]?' (Canonical G4)':'');
    } else { tip.style.display='none'; }
  });
  canvas.addEventListener('mouseleave',function(){tip.style.display='none'});
}

// Populate Donor, LODO, and Motif tables
var dtb=D.getElementById('don-tb');
if(dtb&&G.donors) dtb.innerHTML=G.donors.map(function(r){return '<tr><td><b>'+r.donor+'</b></td><td>'+r.age+'</td><td>'+r.sex+'</td><td>'+r.reps+'</td><td>'+r.batch+'</td><td>'+r.atac_z.toFixed(3)+'</td><td><b>'+r.g4_z.toFixed(3)+'</b></td></tr>'}).join('');

var ltb=D.getElementById('lodo-tb');
if(ltb&&G.lodo) ltb.innerHTML=G.lodo.map(function(r){return '<tr><td><b>'+r.dropped+'</b></td><td>'+r.n+'</td><td>'+r.r_atac.toFixed(3)+'</td><td>'+r.r_g4.toFixed(3)+'</td><td>'+r.r_cond.toFixed(3)+'</td><td><b>'+r.same_sign+'%</b></td><td>'+r.cond_pos+'%</td></tr>'}).join('');

var mtb=D.getElementById('motif-tb'), mflt=D.getElementById('motif-q');
function renderMotifs(q){
  if(!mtb||!G.motifs) return;
  q=(q||'').toLowerCase();
  var rows=G.motifs.filter(function(m){return !q||m.name.toLowerCase().indexOf(q)>=0||m.id.toLowerCase().indexOf(q)>=0});
  mtb.innerHTML=rows.map(function(m){return '<tr><td><b>'+m.name+'</b> <small style="opacity:.65">'+m.id+'</small></td><td>'+m.gc+'%</td><td><b>'+m.or+'</b></td><td>'+m.fdr+'</td><td>'+m.algg_pct+'%</td><td>'+m.atac_z+'</td><td>'+m.g4_z+'</td></tr>'}).join('');
}
renderMotifs('');
if(mflt) mflt.addEventListener('input',function(){renderMotifs(mflt.value)});

window.addEventListener('hashchange',function(){var k=location.hash.slice(1);if(D.getElementById('v-'+k))show(k)});
var h=(location.hash||'#overview').slice(1);if(D.getElementById('v-'+h))show(h);
function hero(){if(window.ArtemisMotion&&ArtemisMotion.revealHero)ArtemisMotion.revealHero();else D.body.classList.add('ap-hero-in')}
window.addEventListener('introdone',hero);
if(!D.getElementById('intro')||D.documentElement.classList.contains('nointro'))setTimeout(hero,60);
})();
