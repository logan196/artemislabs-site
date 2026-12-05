(function(){
  var CSS=[
  '#us-in-action{position:relative;padding:5rem 1.5rem 4rem;max-width:84rem;margin:0 auto}',
  '@media(min-width:768px){#us-in-action{padding:8rem 3.5rem 6rem}}',
  '#us-in-action .uia-eyebrow{display:flex;align-items:center;gap:.75rem;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;letter-spacing:.3em;text-transform:uppercase;color:#14b8a6;margin:0 0 1.25rem}',
  '#us-in-action .uia-eyebrow:before{content:"";width:2rem;height:1px;background:#14b8a6}',
  '#us-in-action h2{font-family:var(--font-display),ui-sans-serif,system-ui,sans-serif;font-weight:700;color:#f8fafc;font-size:clamp(2.5rem,6vw,4.25rem);line-height:1;letter-spacing:-.03em;margin:0 0 1.5rem}',
  '#us-in-action .uia-lede{color:#cbd5e1;font-size:1.0625rem;line-height:1.65;max-width:38rem;margin:0 0 3rem}',
  '#us-in-action .uia-grid{--c:calc((min(100vw,84rem) - 7rem - 110px)/12);display:grid;grid-template-columns:repeat(12,1fr);grid-auto-rows:calc(var(--c)*2.7);gap:10px}',
  '#us-in-action figure{position:relative;margin:0;overflow:hidden;border-radius:.375rem;background:#0e0d16;box-shadow:0 0 0 1px #ffffff1a;opacity:0;transform:translateY(24px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}',
  '#us-in-action figure.in{opacity:1;transform:none}',
  '#us-in-action figure img{display:block;width:100%;height:100%;object-fit:cover;transform:scale(1.05);transition:transform 1.6s cubic-bezier(.2,.7,.2,1)}',
  '#us-in-action figure.in img{transform:scale(1)}',
  '#us-in-action figure:hover img{transform:scale(1.04)}',
  '#us-in-action .f1{grid-column:1/5;grid-row:1/3}',
  '#us-in-action .f2{grid-column:5/9;grid-row:1}',
  '#us-in-action .f3{grid-column:5/9;grid-row:2}',
  '#us-in-action .f3 img{object-position:50% 70%}',
  '#us-in-action .f4{grid-column:9/13;grid-row:1/3}',
  '#us-in-action .f5{grid-column:1/9;grid-row:3}',
  '#us-in-action .f5 img{object-position:50% 46%}',
  '#us-in-action .f6{grid-column:9/13;grid-row:3}',
  '#us-in-action .f7{grid-column:1/5;grid-row:4}',
  '#us-in-action .f8{grid-column:5/9;grid-row:4}',
  '#us-in-action .f9{grid-column:9/13;grid-row:4}',
  '#us-in-action .uia-cap{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;color:#94a3b8;margin:1rem 0 0}',
  '@media(max-width:899px){#us-in-action .uia-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:auto;gap:8px}#us-in-action figure{grid-column:auto!important;grid-row:auto!important;aspect-ratio:3/4}#us-in-action .f1,#us-in-action .f4,#us-in-action .f5{grid-column:1/3!important;aspect-ratio:3/2!important}}',
  '@media(prefers-reduced-motion:reduce){#us-in-action figure,#us-in-action figure img{transition:none;opacity:1;transform:none}}'
  ].join('');
  function build(){
    var s=document.createElement('section');
    s.id='us-in-action'; s.setAttribute('aria-label','Us in action');
    var figs='';
    for(var k=1;k<=9;k++) figs+='<figure class="f'+k+'"><img src="assets/us/p'+k+'.jpg" alt="Photo from a lab visit" loading="lazy" decoding="async"></figure>';
    s.innerHTML='<style>'+CSS+'</style>'+
      '<p class="uia-eyebrow">Us in action</p><h2>Us in action</h2>'+
      '<p class="uia-lede">Our goal is to use data to help wet labs move faster and reach publication sooner. We also value meeting in person. We would love to tour your lab, and we offer in-person consultations and monthly visits so we can learn firsthand where your data comes from.</p>'+
      '<div class="uia-grid">'+figs+'</div><p class="uia-cap">Real photos from our visits to the labs we support.</p>';
    return s;
  }
  function reveal(s){
    var f=s.querySelectorAll('figure');
    if(!('IntersectionObserver' in window)){for(var i=0;i<f.length;i++)f[i].className+=' in';return;}
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.className+=' in';io.unobserve(e.target);}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    for(var j=0;j<f.length;j++)io.observe(f[j]);
  }
  var tries=0;
  function place(){
    if(document.getElementById('us-in-action'))return;
    var t=document.getElementById('umap-interrogated');
    if(!t){ if(tries++<100)setTimeout(place,100); return; }
    var s=build(); t.parentNode.insertBefore(s,t); reveal(s);
  }
  if(document.readyState==='complete')setTimeout(place,300);
  else window.addEventListener('load',function(){setTimeout(place,300)});
})();
