(function(){
  var NS='http://www.w3.org/2000/svg';
  var STAGES=[
    {k:'overview',tab:'Overview',eyebrow:'Explore our genomic services',title:'From the nucleus to the base pair.',
     body:'Pick a layer. See what we measure, how it is drawn, and what comes back to your lab.',
     list:['Bulk RNA-seq','CUT&Tag','Both in one portal']},
    {k:'cuttag',tab:'CUT&Tag',eyebrow:'Chromatin',title:'Where proteins sit on the genome.',
     body:'An antibody guides a tagging enzyme to a histone mark or a transcription factor. Only the tagged DNA is cut free and sequenced, so the signal is clean and it works from small samples.',
     list:['Peak calls and tracks','Differential binding','Gene and motif annotation']},
    {k:'rnaseq',tab:'RNA-seq',eyebrow:'Transcription',title:'What the genome is reading.',
     body:'Reads are counted per gene to show which programs are on. We take it from raw reads to differential expression and pathway views.',
     list:['Counts and quality control','Differential expression','Pathway and cell-type views']},
    {k:'together',tab:'Together',eyebrow:'Integration',title:'Binding next to expression.',
     body:'We lay peaks over expression at the same genes, to see which changes binding explains and which it does not. Both land in one portal you can open, filter and share.',
     list:['Peak-to-gene links','Shared tracks','One interactive portal']}
  ];
  var C={paper:'#f5efe3',ink:'#2b3a46',blue:'#6f8fa6',blueD:'#4a6a82',teal:'#7fb7b0',rose:'#dc8f8a',ochre:'#d9b26a',green:'#7fae7c',violet:'#8f80b4',cream:'#efe6cf'};

  var CSS=[
  '#genomic-explorer{position:relative;max-width:84rem;margin:0 auto;padding:4rem 1.5rem}',
  '@media(min-width:768px){#genomic-explorer{padding:6rem 3.5rem}}',
  '#genomic-explorer .ge-panel{position:relative;overflow:hidden;border-radius:1.25rem;background:'+C.paper+';color:'+C.ink+';box-shadow:0 40px 80px -40px #000,0 0 0 1px #ffffff22;display:grid;grid-template-columns:1fr}',
  '@media(min-width:960px){#genomic-explorer .ge-panel{grid-template-columns:5fr 7fr}}',
  '#genomic-explorer .ge-grain{position:absolute;inset:0;pointer-events:none;opacity:.5;mix-blend-mode:multiply}',
  '#genomic-explorer .ge-text{position:relative;z-index:1;padding:2.25rem 1.75rem;display:flex;flex-direction:column;min-height:30rem}',
  '@media(min-width:960px){#genomic-explorer .ge-text{padding:3.5rem 3rem}}',
  '#genomic-explorer .ge-eyebrow{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.72rem;letter-spacing:.28em;text-transform:uppercase;color:'+C.blueD+';margin:0 0 1rem;display:flex;align-items:center;gap:.7rem}',
  '#genomic-explorer .ge-eyebrow:before{content:"";width:2rem;height:1px;background:'+C.blueD+'}',
  '#genomic-explorer h2{font-family:var(--font-serif),Georgia,serif;font-weight:500;font-size:clamp(2rem,4.2vw,3.25rem);line-height:1.05;letter-spacing:-.01em;margin:0 0 1.1rem;color:'+C.ink+'}',
  '#genomic-explorer .ge-body{font-size:1.02rem;line-height:1.65;color:#41505c;margin:0 0 1.5rem;max-width:28rem}',
  '#genomic-explorer .ge-list{list-style:none;padding:0;margin:0 0 2rem;display:flex;flex-direction:column;gap:.55rem}',
  '#genomic-explorer .ge-list li{display:flex;align-items:center;gap:.7rem;font-size:.95rem;color:'+C.ink+'}',
  '#genomic-explorer .ge-list li:before{content:"";width:.6rem;height:.6rem;border-radius:50%;background:'+C.teal+';box-shadow:0 0 0 3px '+C.teal+'44}',
  '#genomic-explorer .ge-copy{transition:opacity .45s ease,transform .45s ease}',
  '#genomic-explorer .ge-copy.out{opacity:0;transform:translateY(8px)}',
  '#genomic-explorer .ge-nav{margin-top:auto;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}',
  '#genomic-explorer .ge-tab{appearance:none;border:1px solid '+C.blue+'88;background:transparent;color:'+C.ink+';border-radius:999px;padding:.5rem 1rem;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;position:relative;overflow:hidden;transition:background .25s,color .25s,border-color .25s}',
  '#genomic-explorer .ge-tab:hover{border-color:'+C.blueD+'}',
  '#genomic-explorer .ge-tab[aria-selected=true]{background:'+C.ink+';color:'+C.paper+';border-color:'+C.ink+'}',
  '#genomic-explorer .ge-tab i{position:absolute;left:0;bottom:0;height:2px;width:0;background:'+C.teal+'}',
  '#genomic-explorer .ge-arrows{margin-left:auto;display:flex;gap:.4rem}',
  '#genomic-explorer .ge-arrow{appearance:none;width:2.4rem;height:2.4rem;border-radius:50%;border:1px solid '+C.blue+'88;background:transparent;color:'+C.ink+';cursor:pointer;font-size:1rem;line-height:1}',
  '#genomic-explorer .ge-arrow:hover{background:'+C.ink+';color:'+C.paper+'}',
  '#genomic-explorer .ge-cta{display:inline-block;margin-top:1.25rem;font-size:.9rem;color:'+C.blueD+';text-decoration:underline;text-underline-offset:4px}',
  '#genomic-explorer .ge-art{position:relative;min-height:22rem;background:radial-gradient(120% 90% at 70% 40%,#fbf7ee,'+C.paper+' 70%)}',
  '#genomic-explorer svg{display:block;width:100%;height:100%;position:absolute;inset:0}',
  '#genomic-explorer .ge-note{position:absolute;right:1.1rem;bottom:.8rem;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.62rem;letter-spacing:.14em;text-transform:uppercase;color:'+C.blue+';z-index:2}',
  '#genomic-explorer .ge-stage{opacity:0;pointer-events:none;transition:opacity .7s ease}',
  '#genomic-explorer .ge-stage.on{opacity:1;pointer-events:auto}',
  '#genomic-explorer .ge-pin{cursor:pointer}',
  '#genomic-explorer .ge-pin:hover .pinbg{fill:'+C.ink+'}',
  '#genomic-explorer .ge-pin:hover .pintx{fill:'+C.paper+'}',
  '#genomic-explorer .pintx{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:11px;letter-spacing:.12em;fill:'+C.ink+'}',
  '#genomic-explorer .lbl{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:11px;letter-spacing:.1em;fill:'+C.blueD+'}',
  '@media(max-width:959px){#genomic-explorer .ge-art{height:24rem}#genomic-explorer .ge-text{min-height:0}}'
  ].join('');

  function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
  function rnd(seed){var s=seed;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}

  function defs(svg){
    var d=el('defs',{},svg);
    d.innerHTML=
     '<filter id="geEdge" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>'+
     '<filter id="geSoft" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d"/><feGaussianBlur in="d" stdDeviation=".6"/></filter>'+
     '<radialGradient id="geCell" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f3c5b8"/><stop offset=".6" stop-color="'+C.rose+'"/><stop offset="1" stop-color="#c06f6c"/></radialGradient>'+
     '<radialGradient id="geNuc" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#9fa6d6"/><stop offset="1" stop-color="#5f6aa8"/></radialGradient>'+
     '<linearGradient id="geChr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8aa6bb"/><stop offset="1" stop-color="#4f6f87"/></linearGradient>';
  }
  function wash(parent,tag,attrs,color,op){
    // watercolor layering: soft base, darker pooled edge, wobble filter
    var g=el('g',{filter:'url(#geEdge)'},parent);
    var a=Object.assign({},attrs,{fill:color,'fill-opacity':op||.55});
    el(tag,a,g);
    var b=Object.assign({},attrs,{fill:'none',stroke:color,'stroke-opacity':.55,'stroke-width':1.4});
    el(tag,b,g);
    return g;
  }

  function helixMarkup(cx,y0,h,amp,turns,phase,c1,c2){
    var N=60,p1='',p2='',rungs='',i;
    for(i=0;i<=N;i++){
      var t=i/N,y=y0+h*t,a=phase+t*turns*Math.PI*2;
      var x1=cx+amp*Math.sin(a),x2=cx-amp*Math.sin(a);
      p1+=(i?'L':'M')+x1.toFixed(1)+' '+y.toFixed(1);
      p2+=(i?'L':'M')+x2.toFixed(1)+' '+y.toFixed(1);
      if(i%3===0){var d=Math.cos(a);rungs+='<line x1="'+x1.toFixed(1)+'" y1="'+y.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="'+C.blue+'" stroke-opacity="'+(.25+.3*Math.abs(d)).toFixed(2)+'" stroke-width="3" stroke-linecap="round"/>';}
    }
    return '<path d="'+p2+'" fill="none" stroke="'+c2+'" stroke-width="7" stroke-linecap="round" stroke-opacity=".55"/>'+rungs+'<path d="'+p1+'" fill="none" stroke="'+c1+'" stroke-width="7" stroke-linecap="round" stroke-opacity=".75"/>';
  }

  function chromosome(parent,cx,cy,s){
    var g=el('g',{transform:'translate('+cx+' '+cy+') scale('+s+')'},parent);
    var f=el('g',{filter:'url(#geEdge)'},g);
    el('path',{d:'M-46 -78 C -20 -40, 20 40, 52 84',stroke:'url(#geChr)','stroke-width':40,'stroke-linecap':'round',fill:'none','stroke-opacity':.8},f);
    el('path',{d:'M46 -78 C 20 -40, -20 40, -52 84',stroke:'url(#geChr)','stroke-width':40,'stroke-linecap':'round',fill:'none','stroke-opacity':.75},f);
    var r=rnd(7),sp=el('g',{},g),i;
    for(i=0;i<70;i++){var a=r()*Math.PI*2,rr=r()*60;el('circle',{cx:Math.cos(a)*rr*.7,cy:Math.sin(a)*rr*1.3,r:1+r()*2.2,fill:'#fff','fill-opacity':.35+r()*.3},sp);}
    return g;
  }
  function cell(parent,cx,cy,s){
    var g=el('g',{transform:'translate('+cx+' '+cy+') scale('+s+')'},parent);
    wash(g,'ellipse',{cx:0,cy:0,rx:70,ry:60},'#d98c85',.8).firstChild.setAttribute('fill','url(#geCell)');
    var f=el('g',{filter:'url(#geEdge)'},g);
    el('ellipse',{cx:-4,cy:-2,rx:30,ry:26,fill:'url(#geNuc)','fill-opacity':.85},f);
    el('circle',{cx:-8,cy:-6,r:8,fill:'#d99aa7','fill-opacity':.85},f);
    el('ellipse',{cx:38,cy:14,rx:14,ry:8,fill:C.green,'fill-opacity':.7},f);
    el('ellipse',{cx:-40,cy:24,rx:12,ry:7,fill:C.green,'fill-opacity':.7},f);
    el('ellipse',{cx:20,cy:-36,rx:10,ry:6,fill:C.ochre,'fill-opacity':.7},f);
    return g;
  }
  function beads(parent,pts,r,col){
    var g=el('g',{filter:'url(#geSoft)'},parent),out=[];
    for(var i=0;i<pts.length;i++){
      var c=el('circle',{cx:pts[i][0],cy:pts[i][1],r:r,fill:col||C.cream,stroke:C.blue,'stroke-opacity':.55,'stroke-width':1.5,'fill-opacity':.95},g);
      out.push(c);
    }
    return out;
  }
  function pin(parent,x,y,label,go){
    var g=el('g',{'class':'ge-pin',transform:'translate('+x+' '+y+')',tabindex:0,role:'button','aria-label':'Go to '+label},parent);
    var w=label.length*8.2+26;
    el('rect',{'class':'pinbg',x:-w/2,y:-14,width:w,height:28,rx:14,fill:C.paper,stroke:C.ink,'stroke-opacity':.55},g);
    var t=el('text',{'class':'pintx','text-anchor':'middle',y:4},g);t.textContent=label;
    g.addEventListener('click',go);g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
    return g;
  }

  function build(){
    var sec=document.createElement('section');
    sec.id='genomic-explorer';sec.setAttribute('aria-label','Explore our genomic services');
    sec.innerHTML='<style>'+CSS+'</style><div class="ge-panel">'+
      '<svg class="ge-grain" width="100%" height="100%"><filter id="geGrain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  0 0 0 .22 0"/></filter><rect width="100%" height="100%" filter="url(#geGrain)"/></svg>'+
      '<div class="ge-text"><div class="ge-copy"><p class="ge-eyebrow"></p><h2></h2><p class="ge-body"></p><ul class="ge-list"></ul></div>'+
      '<div class="ge-nav" role="tablist" aria-label="Genomic services"></div></div>'+
      '<div class="ge-art"><svg viewBox="0 0 800 560" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Watercolor schematic"></svg><span class="ge-note">Schematic illustration, not data</span></div></div>';
    var svg=sec.querySelector('.ge-art svg');defs(svg);
    var copy=sec.querySelector('.ge-copy'),nav=sec.querySelector('.ge-nav');
    var stages=[],tabs=[],cur=0,t0=performance.now(),running=false,hold=false,AUTO=9000,stageStart=performance.now();
    var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    var anim=[];

    function go(i){
      i=(i+STAGES.length)%STAGES.length;if(i===cur&&copy.dataset.ready)return;
      copy.className='ge-copy out';
      setTimeout(function(){
        var s=STAGES[i];
        copy.querySelector('.ge-eyebrow').textContent=s.eyebrow;
        copy.querySelector('h2').textContent=s.title;
        copy.querySelector('.ge-body').textContent=s.body;
        var ul=copy.querySelector('.ge-list');ul.innerHTML='';s.list.forEach(function(x){var li=document.createElement('li');li.textContent=x;ul.appendChild(li);});
        copy.className='ge-copy';copy.dataset.ready=1;
      },copy.dataset.ready?280:0);
      cur=i;stageStart=performance.now();
      stages.forEach(function(g,j){g.setAttribute('class','ge-stage'+(j===i?' on':''));});
      tabs.forEach(function(b,j){b.setAttribute('aria-selected',j===i?'true':'false');b.firstChild.nextSibling&&0;});
    }
    STAGES.forEach(function(s,i){
      var b=document.createElement('button');b.className='ge-tab';b.setAttribute('role','tab');b.innerHTML='<span>'+s.tab+'</span><i></i>';
      b.addEventListener('click',function(){hold=true;go(i);});tabs.push(b);nav.appendChild(b);
    });
    var ar=document.createElement('div');ar.className='ge-arrows';
    ar.innerHTML='<button class="ge-arrow" aria-label="Previous">&larr;</button><button class="ge-arrow" aria-label="Next">&rarr;</button>';
    ar.firstChild.addEventListener('click',function(){hold=true;go(cur-1);});ar.lastChild.addEventListener('click',function(){hold=true;go(cur+1);});
    nav.appendChild(ar);
    sec.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){hold=true;go(cur+1);}else if(e.key==='ArrowLeft'){hold=true;go(cur-1);}});
    var cta=document.querySelector('a[href^="mailto:"][href*="sample"]');
    if(cta){var a=document.createElement('a');a.className='ge-cta';a.href=cta.getAttribute('href');a.textContent='Request a sample report \u2192';copy.parentNode.insertBefore(a,nav);}

    // ---- stage 0: overview cascade ----
    var s0=el('g',{'class':'ge-stage'},svg);stages.push(s0);
    el('path',{d:'M175 140 C 260 170, 300 200, 340 250',stroke:C.blue,'stroke-opacity':.4,'stroke-width':2,'stroke-dasharray':'2 7',fill:'none','stroke-linecap':'round'},s0);
    el('path',{d:'M400 330 C 380 400, 340 430, 300 450',stroke:C.blue,'stroke-opacity':.4,'stroke-width':2,'stroke-dasharray':'2 7',fill:'none','stroke-linecap':'round'},s0);
    el('path',{d:'M300 460 C 400 500, 500 470, 590 420',stroke:C.blue,'stroke-opacity':.4,'stroke-width':2,'stroke-dasharray':'2 7',fill:'none','stroke-linecap':'round'},s0);
    var gCell=el('g',{},s0);cell(gCell,130,120,1.25);
    var gChr=el('g',{},s0);chromosome(gChr,380,290,1.05);
    var pts0=[],r0=rnd(11);for(var i=0;i<11;i++){var tt=i/10;pts0.push([130+tt*250,470-Math.sin(tt*5)*28+(r0()-.5)*10]);}
    el('path',{d:'M'+pts0.map(function(p){return p[0]+' '+p[1];}).join(' L'),stroke:C.blue,'stroke-opacity':.5,'stroke-width':3,fill:'none',filter:'url(#geSoft)'},s0);
    var b0=beads(s0,pts0,14,C.cream);
    var h0=el('g',{filter:'url(#geSoft)'},s0);
    pin(s0,360,505,'CUT&Tag',function(){hold=true;go(1);});
    pin(s0,640,70,'RNA-seq',function(){hold=true;go(2);});
    pin(s0,520,300,'Together',function(){hold=true;go(3);});
    anim.push(function(t,sv){ // float + helix
      if(sv!==0)return;
      gCell.setAttribute('transform','translate(0 '+(Math.sin(t*.0012)*4).toFixed(1)+')');
      gChr.setAttribute('transform','translate(0 '+(Math.sin(t*.0011+1)*5).toFixed(1)+')');
      h0.innerHTML=helixMarkup(630,110,350,38,3.2,t*.0016,C.ochre,C.teal);
      b0.forEach(function(c,i){c.setAttribute('cy',(pts0[i][1]+Math.sin(t*.002+i)*3).toFixed(1));});
    });

    // ---- stage 1: CUT&Tag ----
    var s1=el('g',{'class':'ge-stage'},svg);stages.push(s1);
    var pts1=[];for(i=0;i<12;i++){pts1.push([90+i*52,170+Math.sin(i*.9)*18]);}
    el('path',{d:'M'+pts1.map(function(p){return p[0]+' '+p[1];}).join(' L'),stroke:C.blue,'stroke-opacity':.55,'stroke-width':3,fill:'none',filter:'url(#geSoft)'},s1);
    var bd1=beads(s1,pts1,16,C.cream);
    var marked=[2,5,9],ab=[],enz=[],frag=[];
    marked.forEach(function(m){
      var g=el('g',{filter:'url(#geSoft)'},s1);
      el('path',{d:'M0 0 L0 -26 M0 -26 L-9 -40 M0 -26 L9 -40',stroke:C.violet,'stroke-width':4,fill:'none','stroke-linecap':'round'},g);
      var e=el('circle',{r:10,cx:0,cy:6,fill:C.ochre,'fill-opacity':.9,stroke:'#b88a3e'},g);
      ab.push(g);enz.push(e);
      var f=el('g',{filter:'url(#geSoft)'},s1);
      el('circle',{r:9,fill:C.rose,'fill-opacity':.85},f);el('path',{d:'M-18 0 L18 0',stroke:C.rose,'stroke-width':3},f);
      frag.push(f);
    });
    // coverage track
    el('line',{x1:70,y1:470,x2:730,y2:470,stroke:C.ink,'stroke-opacity':.5,'stroke-width':1.5},s1);
    var lab1=el('text',{'class':'lbl',x:70,y:495},s1);lab1.textContent='COVERAGE ALONG THE GENOME';
    var cov=el('path',{fill:C.teal,'fill-opacity':.65,stroke:C.blueD,'stroke-opacity':.7,'stroke-width':1.5,filter:'url(#geSoft)'},s1);
    el('line',{x1:200,y1:200,x2:200,y2:200},s1);
    function cov1(k){
      var d='M70 470',x;
      for(x=70;x<=730;x+=6){
        var y=0;marked.forEach(function(m,j){var mx=pts1[m][0]+0,s=(j===1?26:20);y+=Math.exp(-Math.pow((x-mx)/s,2))*(j===1?150:j===2?100:120);});
        y+=6*(.5+.5*Math.sin(x*.13));
        d+=' L'+x+' '+(470-y*k).toFixed(1);
      }
      return d+' L730 470 Z';
    }
    var legend1=el('text',{'class':'lbl',x:90,y:60},s1);legend1.textContent='ANTIBODY + TAGGING ENZYME FIND THE MARK, THEN TAG AND CUT';
    anim.push(function(t,sv){
      if(sv!==1)return;
      var T=((t-stageStart)%9000)/9000; if(reduce)T=.9;
      marked.forEach(function(m,j){
        var bx=pts1[m][0],by=pts1[m][1]+Math.sin(t*.002+m)*0;
        var a=Math.min(1,Math.max(0,(T-.05-j*.04)/.25)),ease=1-Math.pow(1-a,3);
        var sx=bx+(j%2?60:-60),sy=by-130-j*10;
        ab[j].setAttribute('transform','translate('+(sx+(bx-sx)*ease).toFixed(1)+' '+(sy+(by-24-sy)*ease).toFixed(1)+')');
        ab[j].setAttribute('opacity',T<.62?Math.min(1,T*6):Math.max(0,1-(T-.62)*8));
        var c=Math.min(1,Math.max(0,(T-.5-j*.03)/.25)),ce=c*c;
        frag[j].setAttribute('opacity',c>0?1-Math.max(0,(T-.85)*6):0);
        frag[j].setAttribute('transform','translate('+bx+' '+(by-34-ce*70).toFixed(1)+')');
        bd1[m].setAttribute('fill',T>.5?'#f0d9c9':C.cream);
      });
      var k=Math.min(1,Math.max(0,(T-.55)/.3));cov.setAttribute('d',cov1(k*k*(3-2*k)));
      bd1.forEach(function(c,i){c.setAttribute('cy',(pts1[i][1]+Math.sin(t*.0022+i)*2).toFixed(1));});
    });

    // ---- stage 2: RNA-seq ----
    var s2=el('g',{'class':'ge-stage'},svg);stages.push(s2);
    var h2=el('g',{filter:'url(#geSoft)'},s2);
    var lab2=el('text',{'class':'lbl',x:70,y:60},s2);lab2.textContent='GENES ARE READ INTO RNA, THEN COUNTED';
    var rna=[],rr=rnd(5);
    for(i=0;i<7;i++){
      var yy=120+i*52,path='M150 '+(yy)+' ';
      for(var q=0;q<6;q++)path+='q 18 '+(q%2?-16:16)+' 36 0 ';
      var p=el('path',{d:path,stroke:i%2?C.rose:C.violet,'stroke-width':4,fill:'none','stroke-linecap':'round','stroke-opacity':.8,filter:'url(#geSoft)'},s2);
      rna.push({p:p,y:yy,o:rr()});
    }
    el('line',{x1:440,y1:470,x2:740,y2:470,stroke:C.ink,'stroke-opacity':.5,'stroke-width':1.5},s2);
    var bars=[],hs=[.5,.9,.3,.7,.55,.2],cols=[C.teal,C.ochre,C.rose,C.green,C.violet,C.blue];
    hs.forEach(function(h,j){bars.push(el('rect',{x:455+j*47,y:470,width:32,height:0,rx:3,fill:cols[j],'fill-opacity':.7,filter:'url(#geSoft)'},s2));});
    var l2=el('text',{'class':'lbl',x:440,y:495},s2);l2.textContent='READS PER GENE';
    anim.push(function(t,sv){
      if(sv!==2)return;
      var T=((t-stageStart)%8000)/8000; if(reduce)T=.9;
      h2.innerHTML=helixMarkup(90,100,380,26,2.6,t*.0018,C.ochre,C.teal);
      rna.forEach(function(r,j){
        var a=((T*1.4+r.o)%1);
        r.p.setAttribute('transform','translate('+(a*260).toFixed(1)+' 0)');
        r.p.setAttribute('opacity',Math.sin(a*Math.PI).toFixed(2));
      });
      bars.forEach(function(b,j){var k=Math.min(1,Math.max(0,(T-.15-j*.05)/.5)),e=1-Math.pow(1-k,3),h=hs[j]*300*e;b.setAttribute('height',h.toFixed(1));b.setAttribute('y',(470-h).toFixed(1));});
    });

    // ---- stage 3: together ----
    var s3=el('g',{'class':'ge-stage'},svg);stages.push(s3);
    var tl=el('text',{'class':'lbl',x:70,y:62},s3);tl.textContent='CUT&TAG SIGNAL';
    var tl2=el('text',{'class':'lbl',x:70,y:352},s3);tl2.textContent='RNA-SEQ SIGNAL';
    el('line',{x1:70,y1:230,x2:730,y2:230,stroke:C.ink,'stroke-opacity':.45,'stroke-width':1.5},s3);
    el('line',{x1:70,y1:500,x2:730,y2:500,stroke:C.ink,'stroke-opacity':.45,'stroke-width':1.5},s3);
    // gene model
    var gm=el('g',{filter:'url(#geSoft)'},s3);
    el('line',{x1:230,y1:290,x2:690,y2:290,stroke:C.ink,'stroke-opacity':.6,'stroke-width':2},gm);
    [[230,290,30],[330,290,60],[460,290,50],[590,290,100]].forEach(function(e){el('rect',{x:e[0],y:e[1]-12,width:e[2],height:24,rx:3,fill:C.blue,'fill-opacity':.55,stroke:C.blueD,'stroke-opacity':.6},gm);});
    var pr=el('path',{d:'M230 276 L230 258 L252 258',stroke:C.ink,'stroke-width':2,fill:'none','stroke-linecap':'round'},s3);
    var ptxt=el('text',{'class':'lbl',x:262,y:262},s3);ptxt.textContent='PROMOTER';
    var peak=el('path',{fill:C.teal,'fill-opacity':.7,stroke:C.blueD,'stroke-opacity':.7,'stroke-width':1.5,filter:'url(#geSoft)'},s3);
    var peak2=el('path',{fill:C.teal,'fill-opacity':.45,stroke:C.blueD,'stroke-opacity':.5,'stroke-width':1.2,filter:'url(#geSoft)'},s3);
    var rcov=el('path',{fill:C.rose,'fill-opacity':.6,stroke:'#b86a66','stroke-opacity':.7,'stroke-width':1.5,filter:'url(#geSoft)'},s3);
    var link=el('path',{d:'M241 232 L241 330',stroke:C.violet,'stroke-width':2.5,'stroke-dasharray':'5 6','stroke-linecap':'round',fill:'none'},s3);
    var l3=el('text',{'class':'lbl',x:70,y:524},s3);l3.textContent='SAME GENES, TWO READOUTS, ONE VIEW';
    anim.push(function(t,sv){
      if(sv!==3)return;
      var T=((t-stageStart)%7000)/7000; if(reduce)T=.9;
      var k1=Math.min(1,Math.max(0,(T-.05)/.3)),k2=Math.min(1,Math.max(0,(T-.4)/.35)),e1=1-Math.pow(1-k1,3),e2=1-Math.pow(1-k2,3);
      var d='M70 230',x,y;
      for(x=70;x<=730;x+=6){y=Math.exp(-Math.pow((x-245)/20,2))*150+Math.exp(-Math.pow((x-520)/16,2))*55+4*(.5+.5*Math.sin(x*.2));d+=' L'+x+' '+(230-y*e1).toFixed(1);}
      peak.setAttribute('d',d+' L730 230 Z');
      d='M70 230';for(x=70;x<=730;x+=6){y=Math.exp(-Math.pow((x-640)/30,2))*40;d+=' L'+x+' '+(230-y*e1).toFixed(1);}
      peak2.setAttribute('d',d+' L730 230 Z');
      d='M70 500';
      for(x=70;x<=730;x+=6){var inEx=(x>=230&&x<260)||(x>=330&&x<390)||(x>=460&&x<510)||(x>=590&&x<690);y=(inEx?120:6)*(.75+.25*Math.sin(x*.5+3));d+=' L'+x+' '+(500-y*e2).toFixed(1);}
      rcov.setAttribute('d',d+' L730 500 Z');
      link.setAttribute('stroke-dashoffset',(-t*.03).toFixed(1));
      link.setAttribute('opacity',Math.min(1,Math.max(0,(T-.35)*4)));
    });

    go(0);
    function frame(now){if(!running)return;anim.forEach(function(f){f(now,cur);});
      if(!hold&&!reduce&&now-stageStart>AUTO){go(cur+1);}
      var pct=hold?0:Math.min(1,(now-stageStart)/AUTO);tabs.forEach(function(b,j){b.lastChild.style.width=(j===cur?pct*100:0)+'%';});
      requestAnimationFrame(frame);}
    var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){var vis=e.isIntersecting;if(vis&&!running){running=true;stageStart=performance.now();requestAnimationFrame(frame);}else if(!vis)running=false;});},{threshold:.15}):null;
    if(io)io.observe(sec);else{running=true;requestAnimationFrame(frame);}
    sec.addEventListener('mouseenter',function(){if(!hold)AUTO=1e9;});sec.addEventListener('mouseleave',function(){AUTO=9000;stageStart=performance.now();});
    return sec;
  }
  var tries=0;
  function place(){
    if(document.getElementById('genomic-explorer'))return;
    var t=document.getElementById('founders');
    if(!t){if(tries++<100)setTimeout(place,100);return;}
    t.parentNode.insertBefore(build(),t);
  }
  if(document.readyState==='complete')setTimeout(place,300);
  else window.addEventListener('load',function(){setTimeout(place,300)});
})();
