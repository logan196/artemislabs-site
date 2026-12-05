(function(){
var sec=document.getElementById('alive'),cv=document.getElementById('pond'),cx=cv.getContext('2d'),raf,t0,last,run=false,live=false;
var rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
var CODE='{}[]()<>=>;:&&||!==01[i];i++){0x1F<=>$#@/*-+%^~|_.,10110for(;;){}if(!x)=>0xFF&&1||0;<<>>++--(){};',len=CODE.length;
var LS=1,sc=1,P=[],FS=10,CW=6.2,CYC=22;
function size(){var r=sec.querySelector('.stage').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=r.width*d;cv.height=r.height*d;cx.setTransform(d,0,0,d,0,0)}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function sm(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function pulse(p){return p<.3?Math.sin(p/.3*Math.PI/2):Math.pow(Math.cos((p-.3)/.7*Math.PI/2),1.4)}
function put(ch,x,y,a,col){cx.globalAlpha=clamp(a,0,1);cx.fillStyle=col;cx.fillText(ch,x,y)}
function line(pts,col,a0,a1,seed,step){step=step||CW*1.15;var d=0,nxt=0,k=seed|0;
 for(var i=1;i<pts.length;i++){var ax=pts[i-1][0],ay=pts[i-1][1],bx=pts[i][0],by=pts[i][1],sl=Math.hypot(bx-ax,by-ay);
  while(nxt<=d+sl){var f=(nxt-d)/(sl||1),tt=(i-1+f)/(pts.length-1);put(CODE[(k++*7)%len],ax+(bx-ax)*f,ay+(by-ay)*f,a0+(a1-a0)*tt,col);nxt+=step}
  d+=sl}}
function spine(L,N,t,amp,fr,stiff){var p=[],n=[],i;
 for(i=0;i<=N;i++){var s=i/N;p.push([-s*L,amp*L*(stiff+s*s*(1-stiff))*Math.sin(6.2832*(s*1.05-t*fr))])}
 for(i=0;i<=N;i++){var a=p[Math.max(0,i-1)],b=p[Math.min(N,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1;n.push([-dy/m,dx/m])}
 return{p:p,n:n}}
function body(sp,wf,col,edge,seed){var N=sp.p.length-1;
 for(var i=0;i<=N;i++){var hw=wf(i/N);if(hw<1)continue;var n=sp.n[i],c=sp.p[i],m=Math.max(1,Math.floor(hw*2/CW));
  for(var j=0;j<=m;j++){var u=j/m*2-1,e=(j==0||j==m);put(CODE[(seed+i*7+j*3)%len],c[0]+n[0]*u*hw,c[1]+n[1]*u*hw,e?1:.5+.3*Math.sin(i*.7+j),e?edge:col)}}}
function wpt(sp,s,off){var N=sp.p.length-1,i=clamp(Math.round(s*N),0,N),n=sp.n[i],c=sp.p[i];return[c[0]+n[0]*off,c[1]+n[1]*off]}
function limb(x,y,sig,segs,col,k,grow,digits,dcol){var pts=[[x,y]],px=x,py=y,la=0;
 for(var i=0;i<segs.length;i++){var L=segs[i][0]*LS*grow,a=segs[i][1];px+=Math.cos(a)*L;py+=sig*Math.sin(a)*L;pts.push([px,py]);la=a}
 line(pts,col,1,.7,k,CW*.7);var p2=pts.map(function(q){return[q[0]+3*sc,q[1]+3*sc]});line(p2,col,.8,.5,k+3,CW*.7);
 for(var d=0;d<digits;d++){var da=la+(d-(digits-1)/2)*.4,dl=26*sc*Math.min(1,grow+.2);line([[px,py],[px+Math.cos(da)*dl,py+sig*Math.sin(da)*dl]],dcol||col,1,.5,k+d*5,CW*.9)}
 return[px,py]}
function glow(x,y,r,col,a){var g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');cx.globalAlpha=a;cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r,0,6.2832);cx.fill()}
function regen(rg,full){var grow,dg=0,wd=0,top=full?1:.55;
 if(rg<0){grow=1;dg=full?4:5;if(!full)dg=5}
 else if(rg<.12){grow=1-sm(rg/.12)*.85;wd=sm(rg/.12);dg=0}
 else{var q=(rg-.12)/.88;grow=.15+(top-.15)*sm(q);wd=1-sm(q*1.3);dg=full?Math.floor(clamp((q-.55)/.45,0,1)*4+.001):0}
 return{grow:grow,dg:dg,wd:wd}}
function axolotl(t,rg){var L=250*sc,sp=spine(L,42,t,.13,.85,.15);
 var W=function(s){return sc*(s<.1?14+s*120:(s<.5?26-(s-.1)*10:Math.max(1.5,22*Math.pow(1-(s-.5)/.5,.8)+2)))};
 body(sp,W,'#4FC1FF','#CFE8FF',3);
 for(var sg=-1;sg<=1;sg+=2)for(var g=0;g<3;g++){var b=wpt(sp,.11,sg*17*sc),w=Math.sin(t*5+g*1.1+sg),ang=.5+g*.38+w*.1,pts=[];
  for(var i=0;i<=8;i++){var ww=Math.sin(t*4+i*.5+g)*.06*i;pts.push([b[0]-Math.cos(ang+ww)*i*9*sc,b[1]+sg*Math.sin(ang+ww)*i*9*sc])}
  line(pts,'#F48FB1',1,.35,g*9,CW*.9)}
var e=wpt(sp,.07,8*sc),e2=wpt(sp,.07,-8*sc);put('o',e[0],e[1],1,'#04101e');put('o',e2[0],e2[1],1,'#04101e');
 LS=1.5;var sw=Math.sin(6.2832*t*.85),fl=wpt(sp,.2,14*sc),fr=wpt(sp,.2,-14*sc),hl=wpt(sp,.52,13*sc),hr=wpt(sp,.52,-13*sc);
 limb(fr[0],fr[1],-1,[[22*sc,2.0+sw*.4],[18*sc,1.2+sw*.4]],'#9CDCFE',5,1,4);
 limb(hl[0],hl[1],1,[[22*sc,2.3-sw*.5],[18*sc,2.7-sw*.5]],'#9CDCFE',9,1,4);
 limb(hr[0],hr[1],-1,[[22*sc,2.3+sw*.5],[18*sc,2.7+sw*.5]],'#9CDCFE',13,1,4);
 var r=regen(rg,true),gr=rg>=.12,c=gr?'#7CFFB2':'#9CDCFE';
 var tip=limb(fl[0],fl[1],1,[[22*sc,2.2+sw*.5],[18*sc,2.6+sw*.5]],c,1,r.grow,r.dg,c);
 if(r.wd>.02)glow(fl[0]+Math.cos(2.2)*14*sc*r.grow,fl[1]+Math.sin(2.2)*14*sc*r.grow,28*sc,'rgba(124,255,178,.9)',.55*r.wd);
 if(rg>.92){cx.font='bold 16px ui-monospace,Menlo,monospace';put('\u2713',tip[0]+10,tip[1]+16,Math.min(1,(rg-.92)/.08),'#7CFFB2');cx.font=FS+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'}}
function xenopus(t,rg,kp){LS=1.6;var L=150*sc,E=pulse(kp),sp=spine(L,26,t,.012,.4,.9);
 var W=function(s){return sc*(s<.2?10+s*90:(s<.8?28-(s-.2)*20:Math.max(0,16*(1-(s-.8)/.2))))};
 body(sp,W,'#4EC9B0','#D7FFF4',7);
 var e=wpt(sp,.12,7*sc),e2=wpt(sp,.12,-7*sc);put('o',e[0],e[1],1,'#04101e');put('o',e2[0],e2[1],1,'#04101e');
 var f1=wpt(sp,.32,17*sc),f2=wpt(sp,.32,-17*sc);
 limb(f1[0],f1[1],1,[[12*sc,1.9],[10*sc,2.3]],'#9CDCFE',3,1,3);limb(f2[0],f2[1],-1,[[12*sc,1.9],[10*sc,2.3]],'#9CDCFE',6,1,3);
 var a1=1.1+E*1.6,a2=2.9-(1-E)*1.1;
 var h2=wpt(sp,.78,-14*sc);limb(h2[0],h2[1],-1,[[26*sc,a1],[28*sc,a2]],'#4EC9B0',11,1,5,'#D7FFF4');
 var h1=wpt(sp,.78,14*sc),r=regen(rg,false),gr=rg>=.12,c=gr?'#7CFFB2':'#4EC9B0';
 var tip=limb(h1[0],h1[1],1,[[26*sc,a1],[28*sc,a2]],c,1,r.grow,r.dg,'#D7FFF4');
 if(r.wd>.02)glow(h1[0]-8*sc,h1[1]+8*sc,28*sc,'rgba(124,255,178,.9)',.55*r.wd);
 if(rg>.92){cx.font='bold 16px ui-monospace,Menlo,monospace';put('\u00d7',tip[0]+10,tip[1]+14,Math.min(1,(rg-.92)/.08),'#f87171');cx.font=FS+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'}}
function seed(){P=[];for(var i=0;i<110;i++)P.push({x:Math.random(),y:Math.random(),s:Math.random()*.012+.003,p:Math.random()*6.28,r:Math.random()*1.2+.4})}
function frame(el,dt){var w=cv.clientWidth,hh=cv.clientHeight;sc=clamp(Math.min(w/800,hh/470),.6,2);
 cx.clearRect(0,0,w,hh);cx.font=FS+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';cx.textBaseline='middle';cx.textAlign='center';
 for(var q=0;q<P.length;q++){var m=P[q];m.y+=m.s*dt;if(m.y>1.02)m.y=-.02;cx.globalAlpha=.16+.14*Math.sin(el*1.1+m.p);cx.fillStyle='#75BEFF';cx.fillRect(m.x*w,m.y*hh,m.r,m.r)}
 var cyc=el%CYC,rg=cyc<4?-1:clamp((cyc-4)/13,0,1),rg2=cyc<4?-1:clamp((cyc-4.4)/13,0,1);
 if(!live&&el>13){live=true;sec.classList.add('live')}
 var narrow=w<700,axx=w*(narrow?.5:.33)+Math.sin(el*.13)*w*.08,axy=hh*(narrow?.2:.36)+Math.sin(el*.21+1)*hh*.04,ah=Math.cos(el*.13)*.12+Math.sin(el*.21+1)*.08;
 cx.save();cx.translate(axx,axy);cx.rotate(ah);cx.translate(115*sc,0);axolotl(el,rg);cx.restore();
 var kp=(el*.55)%1,E=pulse(kp),fx=w*(narrow?.5:.7)+Math.sin(el*.11+2)*w*.06,fy=hh*(narrow?.46:.4)+Math.sin(el*.19)*hh*.04;
 cx.save();cx.translate(fx,fy);cx.rotate(Math.PI+Math.sin(el*.3)*.1);cx.translate(70*sc+E*9*sc,0);xenopus(el,rg2,kp);cx.restore();
 cx.globalAlpha=1}
function draw(ts){var el=(ts-t0)/1000,dt=Math.min(.05,(ts-last)/1000||.016);last=ts;frame(el+.01,dt);if(run)raf=requestAnimationFrame(draw)}
function play(){cancelAnimationFrame(raf);sec.classList.remove('live');live=false;size();seed();t0=last=performance.now();if(rm){live=true;sec.classList.add('live');frame(20,0);return}run=true;raf=requestAnimationFrame(draw)}
document.getElementById('replayA').addEventListener('click',play);
addEventListener('resize',function(){size();if(rm)frame(20,0)});
var started=false;
new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(!started){started=true;play()}else if(!run&&!rm){run=true;last=performance.now();raf=requestAnimationFrame(draw)}}else{run=false;cancelAnimationFrame(raf)}})},{threshold:.15}).observe(sec);
window.__aliveT=function(t){run=false;cancelAnimationFrame(raf);size();seed();live=true;sec.classList.add('live');frame(t,.016)};
})();
