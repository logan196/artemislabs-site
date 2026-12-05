(function(){
var CSS="#homage-gfp{position:relative;padding:5rem 1.5rem 0;max-width:84rem;margin:0 auto}\n@media(min-width:768px){#homage-gfp{padding:8rem 3.5rem 0}}\n#homage-gfp .hg-eyebrow{display:flex;align-items:center;gap:.75rem;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;letter-spacing:.3em;text-transform:uppercase;color:#14b8a6;margin:0 0 1.25rem}\n#homage-gfp .hg-eyebrow:before{content:\"\";width:2rem;height:1px;background:#14b8a6}\n#homage-gfp h2{font-family:var(--font-display),ui-sans-serif,system-ui,sans-serif;font-weight:700;color:#f8fafc;font-size:clamp(2.5rem,6vw,4.25rem);line-height:1;letter-spacing:-.03em;margin:0 0 1.5rem}\n#homage-gfp .hg-lede{color:#cbd5e1;font-size:1.0625rem;line-height:1.65;max-width:38rem;margin:0 0 2.5rem}\n#homage-gfp .hg-stage{position:relative;height:min(34rem,70vh);min-height:22rem;border-radius:.375rem;overflow:hidden;box-shadow:0 0 0 1px #ffffff1a;background:radial-gradient(90% 70% at 70% 0%,#0a2a4a55 0,#0000 60%),repeating-linear-gradient(100deg,#0000 0 90px,#1a6fb011 90px 140px,#0000 140px 260px),linear-gradient(180deg,#04101e 0,#020812 55%,#01030a 100%)}\n#homage-gfp canvas{position:absolute;inset:0;width:100%;height:100%}\n#homage-gfp .hg-btn{position:absolute;right:1rem;top:1rem;z-index:2;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.7rem;letter-spacing:.1em;color:#cbd5e1;background:#07060b99;border:1px solid #ffffff2e;border-radius:.375rem;padding:.45rem .8rem;cursor:pointer}\n#homage-gfp .hg-btn:hover{border-color:#14b8a6;color:#f8fafc}\n#homage-gfp .hg-cap{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;color:#94a3b8;margin:1rem 0 0}";
var tries=0;
function place(){
 if(document.getElementById('homage-gfp'))return;
 var t=document.getElementById('us-in-action')||document.getElementById('umap-interrogated');
 if(!t){if(tries++<100)setTimeout(place,100);return}
 var H=document.createElement('section');H.id='homage-gfp';H.setAttribute('aria-label','Homage to GFP');
 H.innerHTML='<style>'+CSS+'</style><p class="hg-eyebrow">Homage to GFP</p><h2>Homage to GFP</h2><p class="hg-lede">Green fluorescent protein came from a jellyfish. These jellyfish are drawn from lines of code, and one of them glows with the avGFP sequence. We are still hunting through marine biology for the next one.</p><div class="hg-stage"><canvas role="img" aria-label="Animated illustration: a school of jellyfish drawn from lines of code swims across a dark sea"></canvas><button class="hg-btn" type="button">Replay</button></div><p class="hg-cap">Code-drawn concept art. Not a micrograph.</p>';
 t.parentNode.insertBefore(H,t);start(H);
}
function start(H){
var hero=H.querySelector('.hg-stage'),cv=H.querySelector('canvas'),cx=cv.getContext('2d'),raf,t0,last,J=[],P=[],run=false;
var rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
var CODE='{}[]()<>=>;:&&||!==01{}[]()=>;:ƒx=[i];i++){0x1F<=>$#@/*-+%^~|\\\\_.,10110{()=>}[::]for(;;){}if(!x)=>0xFF&&1||0;<<>>++--(){};const let var def #>>/**/';
var SEQ='ATGAGTAAAGGAGAAGAACTTTTCACTGGAGTTGTCCCAATTCTTGTTGAATTAGATGGTGATGTTAATGGGCACAAATTTTCTGTCAGTGGAGAGGGTGAAGGTGATGCAACATACGGAAAACTTACCCTTAAATTTATTTGCACTACTGGAAAACTACCTGTTCCATGGCCAACACTTGTCACTACTTTCTCTTATGGTGTTCAATGCTTTTCCCGTTATCCGGATCATATGAAACGGCATGAC';
function size(){var r=hero.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=r.width*d;cv.height=r.height*d;cx.setTransform(d,0,0,d,0,0)}
function mk(i,w,hh,fresh){var g=i===0,r=g?.8:(.45+Math.random()*.8),up=Math.random()<.5;
 var th=(up?-1:-1)*(.15+Math.random()*.55); var dir=Math.random()<.8?1:-1; var hd=dir>0?th:(Math.PI-th);
 return{g:g,r:r,hd:hd,x:fresh?(-.2*w):(Math.random()*1.1-.05)*w,y:(g?.45:.15+Math.random()*.75)*hh,v:30+Math.random()*30,ph:Math.random(),sp:.55+Math.random()*.3,off:Math.floor(Math.random()*CODE.length),a:g?1:(.4+r*.35),wob:Math.random()*6.28,pc:0}}
function seed(){var w=cv.clientWidth,hh=cv.clientHeight;J=[];var n=w<700?5:8;for(var i=0;i<n;i++)J.push(mk(i,w,hh,false));P=[];for(var i=0;i<90;i++)P.push({x:Math.random(),y:Math.random(),s:Math.random()*.012+.003,p:Math.random()*6.28,r:Math.random()*1.2+.4})}
function pulse(p){return p<.3?Math.sin(p/.3*Math.PI/2):Math.pow(Math.cos((p-.3)/.7*Math.PI/2),1.4)}
var COLS=['#75BEFF','#3794FF','#4FC1FF','#9CDCFE','#2B8CE0'];
function jelly(j,el,w,hh){
 var R=Math.min(w,hh)*(w<700?.17:.155)*j.r,fs=Math.max(7,R*.115),cw=fs*.6,lh=fs*.95;
 var p=((el*j.sp+j.ph)%1+1)%1,c=pulse(p),pp=pulse(((p-.35)%1+1)%1);
 var bw=R*(1.15-.34*c),bh=R*(.74+.26*c);
 cx.save();cx.translate(j.x,j.y);cx.rotate(j.hd+Math.PI/2+Math.sin(el*.5+j.wob)*.07);
 var g=cx.createRadialGradient(0,-bh*.2,R*.1,0,0,R*2.8);g.addColorStop(0,j.g?'rgba(74,222,128,.22)':'rgba(30,120,220,.2)');g.addColorStop(1,'rgba(0,0,0,0)');cx.globalAlpha=j.a;cx.fillStyle=g;cx.beginPath();cx.arc(0,0,R*2.8,0,6.2832);cx.fill();
 cx.beginPath();cx.moveTo(-bw,0);for(var th=Math.PI;th<=Math.PI*2+.001;th+=Math.PI/36)cx.lineTo(Math.cos(th)*bw,Math.sin(th)*bh);cx.quadraticCurveTo(bw*.5,bh*(.42-.3*c),0,bh*(.3-.2*c));cx.quadraticCurveTo(-bw*.5,bh*(.42-.3*c),-bw,0);cx.closePath();
 cx.fillStyle=j.g?'rgba(40,160,90,.2)':'rgba(0,100,190,.26)';cx.fill();cx.strokeStyle=j.g?'rgba(124,255,178,.8)':'rgba(117,190,255,.6)';cx.lineWidth=1.2;cx.stroke();
 cx.font=fs+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';cx.textBaseline='middle';cx.textAlign='center';
 var col=j.g?'#7CFFB2':COLS[j.off%COLS.length],txt=j.g?SEQ:CODE,len=txt.length,k=j.off;
 for(var ry=-bh+lh*.5;ry<=0;ry+=lh){var u=ry/bh,half=bw*Math.sqrt(Math.max(0,1-u*u)),n=Math.max(2,Math.floor(half*2/cw));
  for(var i=0;i<n;i++){var xp=-half+(i+.5)*(half*2/n),edge=(i<2||i>n-3||ry<-bh+lh*1.6);
   cx.globalAlpha=j.a*(edge?1:.55+.4*Math.sin(el*3+i*.7+ry*.2));cx.fillStyle=edge?'#CFE8FF':col;cx.fillText(txt[(k+i*3+((ry/lh)|0)*11+len*9)%len],xp,ry)}}
 for(var i=0;i<22;i++){var f=i/21*2-1;cx.globalAlpha=j.a;cx.fillStyle='#CFE8FF';cx.fillText(txt[(k+i)%len],f*bw*.98,(1-Math.abs(f))*bh*.1+lh*.3-c*lh*.5)}
 var T=Math.max(7,Math.floor(bw*2/(cw*1.5)));
 for(var t=0;t<T;t++){var u=(t/(T-1))*2-1,sx=u*bw*.92,L=Math.floor(R*(j.g?2.6:3.0)/lh);
  for(var s=1;s<=L;s++){var f=s/L,xx=sx+Math.sin(f*6-el*2*Math.PI*j.sp*1.2+t*.8)*R*.15*f*(1+pp*.7)+u*R*.2*f*(1-c*.5),yy=lh*.7+s*lh*(1+.16*(1-pp)-.1*c);
   cx.globalAlpha=j.a*Math.pow(1-f,1.3)*.9;cx.fillStyle=(t%4===0)?'#9CDCFE':col;cx.fillText(txt[(k+s*5+t*17)%len],xx,yy)}}
 cx.font='bold '+fs*1.15+'px ui-monospace,Menlo,monospace';
 for(var a=0;a<4;a++){var u2=(a-1.5)*.26;for(var s=1;s<=Math.floor(R*2/lh);s++){var f=s*lh/(R*2),xx=u2*bw+Math.sin(f*4.5-el*2*Math.PI*j.sp+a*1.5)*R*.22*f,yy=lh*.5+s*lh;
   cx.globalAlpha=j.a*(1-f)*.95;cx.fillStyle='#E6F3FF';cx.fillText(txt[(k+s*3+a*29)%len],xx,yy)}}
 cx.restore();return c}
function frame(el,dt){var w=cv.clientWidth,hh=cv.clientHeight;cx.clearRect(0,0,w,hh);
 for(var q=0;q<P.length;q++){var m=P[q];m.y+=m.s*dt;m.x+=Math.sin(el*.2+m.p)*.00005;if(m.y>1.02)m.y=-.02;cx.globalAlpha=.18+.15*Math.sin(el*1.1+m.p);cx.fillStyle='#75BEFF';cx.fillRect(m.x*w,m.y*hh,m.r,m.r)}
 J.sort(function(a,b){return a.r-b.r});
 for(var i=0;i<J.length;i++){var j=J[i],R=Math.min(w,hh)*.155*j.r;
  var p=((el*j.sp+j.ph)%1+1)%1,c=pulse(p),dc=c-j.pc;j.pc=c;
  if(dt>0){if(dc>0)j.v+=dc*R*3.1;j.v*=Math.exp(-1.15*dt);j.hd+=Math.sin(el*.3+j.wob)*.05*dt;
   j.x+=Math.cos(j.hd)*j.v*dt;j.y+=Math.sin(j.hd)*j.v*dt+Math.sin(el*.4+j.wob)*4*dt+6*dt}
  var m=R*3.2;if(j.x>w+m||j.x<-m||j.y<-m||j.y>hh+m){var n=mk(j.g?0:1,w,hh,true);var side=Math.random();n.hd=-(.1+Math.random()*.6);if(Math.random()<.2){n.hd=Math.PI-n.hd;n.x=w+R*2.5}else n.x=-R*2.5;n.y=(.3+Math.random()*.8)*hh;Object.assign(j,n,{g:j.g,r:j.r})}
  jelly(j,el,w,hh)}}
function draw(ts){var el=(ts-t0)/1000,dt=Math.min(.05,(ts-last)/1000||.016);last=ts;frame(el+5,dt);raf=requestAnimationFrame(draw)}
function play(){cancelAnimationFrame(raf);hero.classList.remove('on');void hero.offsetWidth;size();seed();t0=last=performance.now();setTimeout(function(){hero.classList.add('on')},60);if(rm)frame(5,0);else raf=requestAnimationFrame(draw)}
function draw(ts){var el=(ts-t0)/1000,dt=Math.min(.05,(ts-last)/1000||.016);last=ts;frame(el+5,dt);if(run)raf=requestAnimationFrame(draw)}
function play(){cancelAnimationFrame(raf);size();seed();t0=last=performance.now();if(rm){frame(5,0);return}run=true;raf=requestAnimationFrame(draw)}
H.querySelector('.hg-btn').addEventListener('click',play);
addEventListener('resize',function(){size();if(rm)frame(5,0)});
var st=false;new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(!st){st=true;play()}else if(!run&&!rm){run=true;last=performance.now();raf=requestAnimationFrame(draw)}}else{run=false;cancelAnimationFrame(raf)}})},{threshold:.1}).observe(H);
window.__hgT=function(t){run=false;cancelAnimationFrame(raf);size();seed();frame(t,.016)};
}
if(document.readyState==='complete')setTimeout(place,300);else addEventListener('load',function(){setTimeout(place,300)});
})();
