(function(){
  function build(){
    var s=document.createElement('section');
    s.id='us-in-action';
    s.setAttribute('aria-label','Us in action');
    s.innerHTML='<style>'+
    '#us-in-action{position:relative;padding:5rem 1.5rem;max-width:80rem;margin:0 auto}'+
    '@media(min-width:768px){#us-in-action{padding:7rem 3.5rem}}'+
    '#us-in-action .uia-eyebrow{display:flex;align-items:center;gap:.75rem;font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;letter-spacing:.25em;text-transform:uppercase;color:#14b8a6;margin:0 0 1rem}'+
    '#us-in-action .uia-eyebrow:before{content:"";width:2rem;height:1px;background:#14b8a6}'+
    '#us-in-action h2{font-family:var(--font-display),ui-sans-serif,system-ui,sans-serif;font-weight:700;color:#f8fafc;font-size:clamp(2.25rem,5vw,3.5rem);line-height:1.05;margin:0 0 1.25rem}'+
    '#us-in-action .uia-lede{color:#cbd5e1;font-size:1.125rem;line-height:1.6;max-width:36rem;margin:0 0 2.5rem}'+
    '#us-in-action .uia-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:.75rem}'+
    '#us-in-action .uia-grid figure{margin:0;overflow:hidden;border-radius:.5rem;border:1px solid #ffffff1f;background:#0e0d16;flex:0 0 calc((100% - 2.25rem)/4);aspect-ratio:3/4}'+
    '#us-in-action .uia-grid img{display:block;width:100%;height:100%;object-fit:cover}'+
    '@media(max-width:900px){#us-in-action .uia-grid figure{flex-basis:calc((100% - .75rem)/2)}}'+
    '#us-in-action .uia-cap{font-family:var(--font-jetbrains),ui-monospace,monospace;font-size:.75rem;color:#94a3b8;margin:1rem 0 0}'+
    '</style>'+
    '<p class="uia-eyebrow">Us in action</p>'+
    '<h2>Us in action</h2>'+
    '<p class="uia-lede">Our goal is to use data to help wet labs move faster and reach publication sooner. We also value meeting in person. We would love to tour your lab, and we offer in-person consultations and monthly visits so we can learn firsthand where your data comes from.</p>'+
    '<div class="uia-grid">'+
    [1,2,3,4,5,6,7].map(function(k){return '<figure><img src="assets/us/p'+k+'.jpg" alt="Photo from a lab visit" loading="lazy" decoding="async"></figure>';}).join('')+
    '</div><p class="uia-cap">Real photos from our visits to the labs we support.</p>';
    return s;
  }
  var tries=0;
  function place(){
    if(document.getElementById('us-in-action'))return;
    var t=document.getElementById('umap-interrogated');
    if(!t){ if(tries++<100)setTimeout(place,100); return; }
    t.parentNode.insertBefore(build(),t);
  }
  if(document.readyState==='complete')setTimeout(place,300);
  else window.addEventListener('load',function(){setTimeout(place,300)});
})();
