(function(){
if(window.__ml)return;window.__ml=1;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var t=document.getElementById(a.getAttribute('href').slice(1));if(t){e.preventDefault();e.stopPropagation();t.scrollIntoView({behavior:RM?'auto':'smooth'})}},true);
function start(){
/* dock */
var items=[['thesis','Thesis'],['umap-interrogated','Spatial'],['pipeline','Portal'],['whatwedo','What we do'],['copilot','Co-scientist'],['founders','Team'],['bigthesis','Built for'],['contact','Book']];

/* injected sections: the hunt, the people behind it */
function mk(html,before,id){var el=document.createElement('section');el.id=id;el.className='ml-sec';el.innerHTML=html;var ref=document.getElementById(before);if(ref&&ref.parentNode)ref.parentNode.insertBefore(el,ref);return el}
var ppl=mk('<div class="ml-wrap"><p class="ml-eye">The people behind it</p><p class="ml-scr" id="ml-scr" role="status" aria-live="off"><span id="ml-st"></span><span class="ml-caret" aria-hidden="true"></span></p><p class="ml-sub"><b>Bella Germano</b>, Co-Founder and COO, and <b>Logan Beharry</b>, Co-Founder and CEO. Both Caltech B.S. Artemis is backed by Bill Gross, founder of Idealab and a fellow Caltech alum.</p></div>','founders','people');

/* cuts requested by Logan: founders copy block, 06 THE STACK */
(function(){var h=[].filter.call(document.querySelectorAll('#founders h2'),function(e){return /^Built by two scientists/.test(e.textContent.trim())})[0];
if(h){var n=h.nextElementSibling;h.style.display='none';if(n&&n.tagName==='P'&&/met at Caltech/.test(n.textContent))n.style.display='none'}
[].forEach.call(document.querySelectorAll('section'),function(sec){var p=sec.querySelector('p');if(p&&/^06 \u00b7 THE STACK/i.test(p.textContent.trim()))sec.style.display='none'});
[].forEach.call(document.querySelectorAll('section p'),function(e){if(e.children.length)return;if(/^07 \u00b7 THE STACK/i.test(e.textContent.trim()))e.textContent=e.textContent.replace(/^07/,'06')})})();
var big=mk('<div class="ml-bigwrap"><p class="ml-eye">Built for</p><h2 class="ml-big">Computational biology, built for <span class="ml-bigw" id="ml-bw" role="status" aria-label="your public data"><span class="ml-bww" id="ml-ba">your public data</span><span class="ml-bww" id="ml-bb" aria-hidden="true"></span></span></h2><p class="ml-bsub">A computational biology firm. <b>The in-house comp bio team a lab does not have, without the hire.</b></p></div>','contact','bigthesis');big.className='ml-sec ml-bigsec';
(function(){var W=['your public data','your lab','PIs without a bioinformatician','the next paper'],A=document.getElementById('ml-ba'),B=document.getElementById('ml-bb'),box=document.getElementById('ml-bw'),cur=0,busy=0;
function look(el,f){el.style.filter=f>=1?'none':'blur('+Math.min(8/f-8,60).toFixed(1)+'px)';el.style.opacity=Math.pow(f,.4).toFixed(3)}
function go(){if(busy)return;busy=1;var n=(cur+1)%W.length;B.textContent=W[n];if(RM){A.textContent=W[n];B.textContent='';cur=n;busy=0;return}var t0=performance.now();(function f(t){var x=Math.min(1,(t-t0)/1000),e=x*x*(3-2*x);look(A,1-e);look(B,e);if(x<1)requestAnimationFrame(f);else{A.textContent=W[n];B.textContent='';A.style.filter='none';A.style.opacity=1;B.style.opacity=0;cur=n;busy=0;box.setAttribute('aria-label',W[n])}})(t0)}
var on=false;new IntersectionObserver(function(es){on=es[0].isIntersecting}).observe(box);setInterval(function(){if(on)go()},2800);box.onclick=go})();
/* use cases: tighter copy, same cards */
(function(){var u=document.getElementById('usecases');if(!u)return;var h=u.querySelector('h2');if(h){h.innerHTML='Three public datasets, <span class="text-violet">read end to end.</span>';}
var p=u.querySelector('h2 + p');if(p)p.textContent='Each one is a live portal. Pan the sections, pick a gene, check the numbers behind the figure.'})();
var di=[['hunt','The hunt'],['people','People']];
/* goo word morph */
(function(){var W=['Spatial','Single-cell','Long-read','Bulk RNA-seq'],A=document.getElementById('ml-ga'),B=document.getElementById('ml-gb'),box=document.getElementById('ml-morph'),cur=0,busy=0;if(!box)return;
function look(el,f){el.style.filter=f>=1?'none':'blur('+Math.min(8/f-8,60).toFixed(1)+'px)';el.style.opacity=Math.pow(f,.4).toFixed(3)}
function go(){if(busy)return;busy=1;var n=(cur+1)%W.length;B.textContent=W[n];if(RM){A.textContent=W[n];B.textContent='';cur=n;busy=0;return}var t0=performance.now();(function f(t){var x=Math.min(1,(t-t0)/1000),e=x*x*(3-2*x);look(A,1-e);look(B,e);if(x<1)requestAnimationFrame(f);else{A.textContent=W[n];B.textContent='';A.style.filter='none';A.style.opacity=1;B.style.opacity=0;cur=n;busy=0;box.setAttribute('aria-label',W[n])}})(t0)}
var on=false;new IntersectionObserver(function(es){on=es[0].isIntersecting}).observe(box);setInterval(function(){if(on)go()},2600);box.onclick=go})();
/* scramble line */
(function(){var line=document.getElementById('ml-scr'),tx=document.getElementById('ml-st'),P=['Built by Caltech researchers','Founded by two Caltech graduates','Backed by Bill Gross of Idealab'],G='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=/<>',idx=0,on=false;
tx.textContent=P[0];line.setAttribute('aria-label',P[0]);
function dec(txt){if(RM){tx.textContent=txt;return}var t0=performance.now(),at=[].map.call(txt,function(_,k){return 150+k*32+Math.random()*260});(function f(t){var e=t-t0,o='',d=true;for(var k=0;k<txt.length;k++){if(txt[k]===' '||e>=at[k])o+=txt[k];else{o+=G[Math.random()*G.length|0];d=false}}tx.textContent=o;if(!d)requestAnimationFrame(f);else tx.textContent=txt})(t0)}
new IntersectionObserver(function(es){on=es[0].isIntersecting;if(on)dec(P[idx])}).observe(line);
setInterval(function(){if(!on)return;idx=(idx+1)%P.length;line.setAttribute('aria-label',P[idx]);dec(P[idx])},3800);line.onpointerenter=function(){dec(P[idx])}})();
items=items.filter(function(i){return i[0]!=='founders'});items.splice(items.length-2,0,['people','People']);
if(innerWidth<600)items=items.filter(function(i){return ['thesis','copilot','people','contact'].indexOf(i[0])>-1});
var d=document.createElement('nav');d.id='ml-dock';d.setAttribute('aria-label','Sections');
items.forEach(function(i){if(!document.getElementById(i[0]))return;var a=document.createElement('a');a.href='#'+i[0];a.textContent=i[1];a.dataset.t=i[0];a.onclick=function(e){e.preventDefault();document.getElementById(i[0]).scrollIntoView({behavior:RM?'auto':'smooth'})};d.appendChild(a)});
document.body.appendChild(d);
d.addEventListener('pointermove',function(e){[].forEach.call(d.children,function(a){var r=a.getBoundingClientRect(),k=Math.max(0,1-Math.abs(e.clientX-(r.left+r.width/2))/110);a.style.transform='translateY('+(-5*k)+'px) scale('+(1+.16*k)+')'})});
d.addEventListener('pointerleave',function(){[].forEach.call(d.children,function(a){a.style.transform=''})});
function upd(){var y=scrollY+innerHeight*.4,cur=null;items.forEach(function(i){var e=document.getElementById(i[0]);if(e&&e.getBoundingClientRect().top+scrollY<=y)cur=i[0]});
[].forEach.call(d.children,function(a){a.classList.toggle('act',a.dataset.t===cur)});d.classList.toggle('on',scrollY>innerHeight*.5)}
addEventListener('scroll',upd,{passive:true});upd();
/* scramble: text nodes, settles fast */
var G='!<>-_/[]{}=+*^?#ACGT01';
function scr(el,ms){if(RM||el.__s)return;el.__s=1;var tn=[],w=document.createTreeWalker(el,4),n;while(n=w.nextNode())if(n.nodeValue.trim())tn.push([n,n.nodeValue]);
var t0=performance.now();(function f(t){var p=Math.min(1,(t-t0)/ms);tn.forEach(function(x){var s=x[1],o='';for(var i=0;i<s.length;i++){var c=s[i];o+=(c===' '||i<s.length*p)?c:G[Math.random()*G.length|0]}x[0].nodeValue=o});
if(p<1)requestAnimationFrame(f);else tn.forEach(function(x){x[0].nodeValue=x[1]})})(t0)}
/* reveal */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);var t=e.target;
if(t.classList.contains('ml-hide')){t.classList.add('ml-in');t.classList.remove('ml-hide')}
if(t.dataset.scr)scr(t,420)})},{threshold:.25});
[].forEach.call(document.querySelectorAll('section h2'),function(h){h.dataset.scr=1;io.observe(h)});
var bk=document.querySelector('section[aria-label="Backing"] p');if(bk){bk.dataset.scr=1;io.observe(bk)}
[].forEach.call(document.querySelectorAll('section > div > p:first-child, section h2 + p'),function(p){if(RM||p.getBoundingClientRect().top<innerHeight)return;p.classList.add('ml-hide');io.observe(p)});
/* thesis word roll */
var em=document.querySelector('#thesis em');if(em&&!RM){var words=['query it.','reanalyze it.','interrogate it.'],k=0,run=false;
em.style.display='inline-block';em.style.transition='transform .45s var(--ml-ease),opacity .3s';
new IntersectionObserver(function(es){if(!es[0].isIntersecting||run)return;run=true;
var iv=setInterval(function(){em.style.transform='translateY(55%)';em.style.opacity='0';setTimeout(function(){em.textContent=words[k];k++;em.style.transform='none';em.style.opacity='1'},300);if(k>=words.length-1)clearInterval(iv)},1700)}).observe(em)}
}
if(document.readyState==='complete')setTimeout(start,1200);else addEventListener('load',function(){setTimeout(start,1200)});
})();
