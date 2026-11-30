/* HallaTalent roolipolut v1 (29.11.2026). Kaksi kelattavaa polkua (.ht-polku) ja kohtaavat polut (.vp).
   Vierityksen mekaniikka on tiedostosta hallasport/shared/pk.js (v3r): apufunktiot cl ja seg (rivit 26-27), geo (rivit 94-95),
   stale (rivi 98), scrollPos (rivit 100-101), progress (rivi 102), tekstien häivytys ja vaiheen valinta (rivit 171-174),
   tapahtumat (rivit 189-194) sekä pallurat (rivit 198-202). Muutokset: osioita on kaksi, vaiheita viisi, ja laite pysyy paikallaan (kiertoa ja muotoa ei käytetä).
   Kohtaavien polkujen viivat: hallabit.fi index.html rivi 772 sellaisenaan alempana. */
(function(){
  var secs=[].slice.call(document.querySelectorAll('.ht-polku'));
  if(!secs.length||!secs[0].querySelector('.pk-track'))return;
  var root=document.documentElement;
  root.classList.add('pk-on');
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  var zoomDirty=false, zoomT=0;
  function pinchOn(){var vv=window.visualViewport; return !!(vv&&Math.abs(vv.scale-1)>0.02);}
  function cl(x){return x<0?0:x>1?1:x}
  function seg(p,a,b){return cl((p-a)/(b-a))}
  /* Yläpalkin korkeus näyttämön yläreunaksi. Arvo päivitetään vain kiinnittyvästä palkista. Kapealla palkki on hetken staattinen,
     kunnes valikkoskripti on ajettu (shared/sport-valikko.css rivi 137); silloin CSS:n oletus 69px pysyy, jotta lohkojen korkeus ei muutu latauksen aikana. */
  function palkki(){var h=document.querySelector('header.top'), v=0;
    if(h){var cs=getComputedStyle(h); if(cs.position==='sticky'||cs.position==='fixed')v=Math.round(h.getBoundingClientRect().height);}
    if(v>0&&root.style.getPropertyValue('--ht-palkki')!==v+'px')root.style.setProperty('--ht-palkki',v+'px');}
  function scrollPos(){var y=window.scrollY; if(typeof y!=='number'||!isFinite(y))y=window.pageYOffset||0;
    var max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight); return y<0?0:y>max?max:y}
  var F=.04;
  var polut=secs.map(function(sec){
    var o={sec:sec, track:sec.querySelector('.pk-track'), stage:sec.querySelector('.pk-stage'),
      steps:sec.querySelectorAll('.pk-texts .pk-step'), prog:sec.querySelectorAll('.pk-dots .pk-dot'), G:null, last:-1};
    o.geo=function(){if(pinchOn()){zoomDirty=true;return;} var y=window.pageYOffset||document.documentElement.scrollTop||0, r=o.track.getBoundingClientRect();
      o.G={top:r.top+y, span:o.track.offsetHeight-o.stage.offsetHeight, tH:o.track.offsetHeight, sH:o.stage.offsetHeight, w:window.innerWidth, h:window.innerHeight}};
    o.stale=function(){return !o.G||o.track.offsetHeight!==o.G.tH||o.stage.offsetHeight!==o.G.sH};
    o.progress=function(){if(o.stale())o.geo(); if(!(o.G.span>0))return 0; var p=(scrollPos()-o.G.top)/o.G.span; return isFinite(p)?cl(p):0};
    o.frame=function(){
      var p=o.progress(), N=o.steps.length, j, wv=[];
      /* Vaihe j näkyy edistymän välillä j/N ja (j+1)/N; häivytys F:n matkalla rajan molemmin puolin. Ensimmäinen ja viimeinen pysyvät näkyvissä reunoilla. */
      for(j=0;j<N;j++){var a=j/N, b=(j+1)/N, sis=j===0?1:seg(p,a,a+F), ulos=j===N-1?1:1-seg(p,b-F,b); wv[j]=sis*ulos;}
      for(j=0;j<N;j++){var s=o.steps[j]; s.style.opacity=wv[j].toFixed(3); s.style.transform='translateY('+((1-wv[j])*10).toFixed(1)+'px)'; s.style.visibility=wv[j]<.01?'hidden':'visible';}
      var k=Math.min(N-1,Math.floor(p*N));
      if(k!==o.last){o.last=k;
        for(var n=0;n<N;n++){if(o.prog[n]){o.prog[n].classList.toggle('on',n===k); if(n===k)o.prog[n].setAttribute('aria-current','step'); else o.prog[n].removeAttribute('aria-current');}
          o.steps[n].setAttribute('aria-hidden',n===k?'false':'true');}
        o.sec.setAttribute('data-aktiivinen',String(k));}
      o.sec._htPolku={p:p,k:k,wv:wv};
    };
    [].forEach.call(o.prog,function(btn){btn.addEventListener('click',function(){var k=+btn.getAttribute('data-s'), N=o.steps.length; o.geo(); if(!(o.G.span>0))return;
      var y=Math.round(o.G.top+((k+.5)/N)*o.G.span), max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight); y=y<0?0:y>max?max:y;
      var inst=mq.matches; try{window.scrollTo({top:y,left:0,behavior:inst?'instant':'smooth'});}catch(e){window.scrollTo(0,y);}
      if(inst){document.documentElement.scrollTop=y;} req();});});
    return o;
  });
  var raf=0;
  function frame(){raf=0; polut.forEach(function(o){o.frame();});}
  function req(){if(!raf)raf=requestAnimationFrame(frame)}
  function reset(){if(pinchOn()){zoomDirty=true;return;} palkki(); polut.forEach(function(o){o.geo();}); req();}
  function onZoomResize(){
    if(pinchOn()){zoomDirty=true;return;}
    if(zoomDirty){clearTimeout(zoomT);zoomT=setTimeout(function(){zoomDirty=false;reset();},150);return;}
    reset();
  }
  reset();
  window.addEventListener('scroll',req,{passive:true});
  window.addEventListener('resize',onZoomResize);
  window.addEventListener('orientationchange',function(){setTimeout(reset,250)});
  window.addEventListener('load',reset);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(reset);
  if(window.visualViewport)window.visualViewport.addEventListener('resize',onZoomResize);
  /* Muutos pk.js:n riviin 194: reset ajetaan seuraavassa ruudussa, jotta tyylimuutos ei osu ResizeObserverin kierrokseen (WebKit). */
  if('ResizeObserver' in window){var lastBH=0;new ResizeObserver(function(){var h=document.body.offsetHeight; if(h!==lastBH){lastBH=h;requestAnimationFrame(reset);}}).observe(document.body);}
  if(mq.addEventListener)mq.addEventListener('change',reset);
})();
/* hallabit.fi index.html rivi 772, sellaisenaan */
(function(){var v=document.querySelector('.vp');if(!v||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;v.classList.add('anim');var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){v.classList.add('nakyy');o.disconnect();}},{threshold:.3});o.observe(v);})();
