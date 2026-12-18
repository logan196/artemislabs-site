/* Artemis portal motion. Vanilla JS, no dependencies. Pair with motion.css.
   Count-ups, staged reveals, plot draw-ins, ripples, jump highlights.
   Each animation runs once on first view. No continuous loops. */
(function(){
  "use strict";
  var W=window,D=document,H=D.documentElement;
  var AM=W.ArtemisMotion=W.ArtemisMotion||{};
  var Q=W.URLSearchParams?new URLSearchParams(location.search):null;
  var reduced=W.matchMedia&&W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(Q&&Q.has("apreduced")) reduced=Q.get("apreduced")!=="0";
  AM.reduced=reduced;
  H.classList.add("ap-js");
  if(reduced) H.classList.add("ap-reduced");

  function clamp(x,a,b){return x<a?a:x>b?b:x}
  function eo3(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)}
  function el(tag,cls){var e=D.createElement(tag);if(cls)e.className=cls;return e}
  function vis(n){if(!n)return false;var r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<W.innerHeight+80}
  function parseNum(s){
    var m=String(s).match(/^(\D*?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(.*)$/);
    if(!m)return null;
    var intPart=m[2],dec=m[3]||"";
    return{pre:m[1],val:parseFloat(intPart.replace(/,/g,""))+0,comma:intPart.indexOf(",")>=0,dp:dec?dec.length-1:0,post:m[4],orig:s};
  }
  function fmtNum(p,v){
    var s=v.toFixed(p.dp);
    if(p.comma){var parts=s.split(".");parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,",");s=parts.join(".");}
    return p.pre+s+p.post;
  }
  AM.parseNum=parseNum;AM.fmtNum=fmtNum;

  var counted=new WeakSet();
  function countUp(node,dur){
    if(!node||counted.has(node))return;
    var p=parseNum((node.textContent||"").trim());
    counted.add(node);
    if(!p||reduced)return;
    var t0=performance.now();
    node.classList.add("ap-counting");
    (function step(now){
      var k=clamp((now-t0)/(dur||1100),0,1);
      if(k<1){node.textContent=fmtNum(p,p.val*eo3(k));requestAnimationFrame(step)}
      else{node.textContent=p.orig;node.classList.remove("ap-counting")}
    })(t0);
  }
  AM.countUp=countUp;

  var heroDone=false;
  function revealHero(){
    if(heroDone)return;heroDone=true;
    D.body.classList.add("ap-hero-in");
    var nodes=D.querySelectorAll(".stats .stat b, .hero .stat b");
    if(reduced)return;
    setTimeout(function(){[].forEach.call(nodes,function(n,i){setTimeout(function(){countUp(n,1100)},i*90)})},220);
  }
  AM.revealHero=revealHero;

  var io=null;
  function armReveals(root){
    root=root||D;
    var sel=".kx-card,.sx-card,.fig,figure.fig";
    var nodes=[].slice.call(root.querySelectorAll(sel));
    if(!nodes.length)return;
    if(reduced){nodes.forEach(function(n){n.classList.add("ap-in")});return}
    if(!io&&"IntersectionObserver"in W){
      io=new IntersectionObserver(function(es){
        es.forEach(function(e){
          if(!e.isIntersecting)return;
          e.target.classList.add("ap-in");
          io.unobserve(e.target);
        });
      },{threshold:0.18,rootMargin:"0px 0px -8% 0px"});
    }
    nodes.forEach(function(n,i){
      if(n.classList.contains("ap-in")||n.classList.contains("ap-rv"))return;
      if(!vis(n)&&!n.closest(".view.on"))return;
      n.style.setProperty("--ap-d",(i%12)*70+"ms");
      n.classList.add("ap-rv");
      if(io) io.observe(n);
      else n.classList.add("ap-in");
      /* safety: if already on screen, reveal on the next frame */
      if(vis(n)) requestAnimationFrame(function(){n.classList.add("ap-in")});
    });
  }
  AM.armReveals=armReveals;

  function highlight(node){
    if(!node)return;
    node.classList.remove("ap-hl");
    void node.offsetWidth;
    node.classList.add("ap-hl");
    setTimeout(function(){node.classList.remove("ap-hl")},1300);
  }
  AM.highlight=highlight;

  function ripple(b,e){
    if(!b||reduced)return;
    var r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2.2,rp=el("span","ap-ripple");
    var x=(e&&e.clientX!=null)?e.clientX:r.left+r.width/2,y=(e&&e.clientY!=null)?e.clientY:r.top+r.height/2;
    rp.style.width=rp.style.height=s+"px";
    rp.style.left=(x-r.left-s/2)+"px";
    rp.style.top=(y-r.top-s/2)+"px";
    if(getComputedStyle(b).position==="static") b.style.position="relative";
    b.classList.add("ap-rippling");b.appendChild(rp);
    setTimeout(function(){rp.remove()},650);
  }
  AM.ripple=ripple;

  var drawn={};
  function drawInSvg(svg,key){
    if(!svg)return;
    key=key||(svg.getAttribute("class")||"svg");
    if(reduced||drawn[key])return;
    if(svg.clientWidth<8)return;
    drawn[key]=1;
    var bars=svg.querySelectorAll("rect"),dots=svg.querySelectorAll("circle"),bi=0,di=0;
    bars.forEach(function(r){
      var w=+r.getAttribute("width")||0,h=+r.getAttribute("height")||0;
      if(w<12||h<6)return; /* skip legend swatches */
      r.setAttribute("data-ap-bar","1");
      r.style.setProperty("--ap-d",(bi++*32)+"ms");
    });
    dots.forEach(function(c){
      if((+c.getAttribute("r")||0)<0.5)return;
      c.setAttribute("data-ap-dot","1");
      c.style.setProperty("--ap-d",(di++*18)+"ms");
    });
    svg.classList.add("ap-drawin");
    requestAnimationFrame(function(){requestAnimationFrame(function(){svg.classList.add("ap-drawn")})});
  }
  AM.drawInSvg=drawInSvg;

  function drawInBars(root,key){
    if(!root)return;
    key=key||"bars";
    if(reduced||drawn[key])return;
    if(root.clientWidth<8)return;
    drawn[key]=1;
    var row=root.querySelectorAll(".sx-bb,.kx-bb");
    root.classList.add("ap-barin");
    [].forEach.call(row,function(b,i){b.style.setProperty("--ap-d",(i*40)+"ms")});
    requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add("ap-drawn")})});
  }
  AM.drawInBars=drawInBars;

  var fades={};
  function startFade(key,groups,opts){
    opts=opts||{};
    if(reduced)return null;
    var rec=fades[key];
    if(rec&&rec.done)return null;
    if(!rec){
      var list=[],seen={};
      if(groups&&groups.length){for(var i=0;i<groups.length;i++){var g=groups[i];if(!seen[g]){seen[g]=1;list.push(g)}}}
      rec=fades[key]={t0:performance.now(),groups:list,delay:opts.delay||75,dur:opts.dur||520,done:false};
    }
    return{
      alpha:function(g){
        var i=rec.groups.indexOf(g);
        if(i<0){rec.groups.push(g);i=rec.groups.length-1}
        var k=(performance.now()-rec.t0-i*rec.delay)/rec.dur;
        if(k<=0)return 0;if(k>=1)return 1;return k*k*(3-2*k);
      },
      tick:function(fn){
        var tot=Math.max(1,rec.groups.length)*rec.delay+rec.dur+40;
        if(performance.now()-rec.t0>=tot){rec.done=true;return}
        requestAnimationFrame(fn);
      }
    };
  }
  AM.startFade=startFade;

  function armHero(){
    [].forEach.call(D.querySelectorAll(".hero .eyebrow,.hero h1,.hero .lede,.hero .sub,.hero a.btn,.hero .btn"),function(n,i){
      n.classList.add("ap-h");n.style.setProperty("--ap-d",(i*70)+"ms");
    });
    var ov=D.querySelector("#v-overview.view.on, #v-overview");
    if(ov&&ov.classList.contains("on")||(!D.querySelector(".view.on")&&ov)) revealHero();
  }

  function onView(){
    var on=D.querySelector(".view.on")||D;
    armReveals(on);
    var svg=on.querySelector("svg.kx-svg, svg.ap-plot");
    if(svg&&svg.childNodes.length){
      var viewBtn=on.querySelector("[data-view].on");
      drawInSvg(svg,(on.id||"view")+":"+(viewBtn&&viewBtn.dataset.view||"plot"));
    }
    var bars=on.querySelector("#sx-bars,.sx-bars");
    if(bars&&bars.children.length) drawInBars(bars,(on.id||"view")+":bars");
    if(on.id==="v-overview") revealHero();
  }

  function jumpTarget(from){
    if(!from)return null;
    if(from.getAttribute("data-bf")) return D.getElementById(from.getAttribute("data-bf"))||from;
    if(from.classList.contains("kx-card")||from.closest(".kx-card")) return (from.closest(".kx")||D).querySelector(".kx-panel");
    if(from.classList.contains("sx-card")||from.getAttribute("data-sf")||from.getAttribute("data-sx")||from.getAttribute("data-f")) return D.getElementById("sx-view")||D.getElementById("sx-detail");
    var href=from.getAttribute("href")||"";
    if(href.charAt(0)==="#"){var id=href.slice(1);return D.getElementById("v-"+id)||D.getElementById(id)}
    return null;
  }

  function bind(){
    armHero();
    armReveals(D);
    D.addEventListener("pointerdown",function(e){
      var b=e.target.closest&&e.target.closest(".btn,.kx-card,.sx-card,button,[data-sf],[data-sx]");
      if(!b||b.closest("select,input"))return;
      ripple(b,e);
    },{passive:true});
    D.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest(".kx-card,.sx-card,[data-sf],[data-sx],[data-bf],.side a[data-v],a.btn[href^='#']");
      if(!b)return;
      var t=jumpTarget(b);
      if(!t)return;
      setTimeout(function(){onView();highlight(t)},reduced?0:220);
    },{passive:true});
    W.addEventListener("hashchange",function(){setTimeout(onView,60)});
    if("MutationObserver"in W){
      var mo=new MutationObserver(function(){onView()});
      [].forEach.call(D.querySelectorAll(".view,.kx,.sx,#sx"),function(n){
        mo.observe(n,{attributes:true,attributeFilter:["class","style"],childList:true,subtree:false});
      });
      /* finding cards are injected after fetch */
      var host=D.querySelector(".kx")||D.querySelector("#sx,.sx");
      if(host) new MutationObserver(function(){armReveals(D)}).observe(host,{childList:true,subtree:true});
    }
    onView();
  }

  function start(){bind()}
  if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",start);else start();
})();
