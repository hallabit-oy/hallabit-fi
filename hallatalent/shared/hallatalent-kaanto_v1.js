/* HallaTalent ajo8: rekrytoijan osion puhelin kääntyy vierityksen mukana läppäriksi. Kopioitu hallabit.fi HallaLink -sivun
   päiväkulusta (hallalink/shared/pk.js, sama tiedosto HallaSportissa): cl, seg, sm, kiertokäyrä (RA, rp, eio), L, f1, rr, mix,
   puhelimen ja läppärin mitat (measure), ensimmäinen kierto 0 ja 90 asteen välillä (frame: muodon sekoitus, kulma, sisällön häivytys,
   läppärin pohjaosa, kamera, varjo), fitK ja scrollPos sellaisenaan. Sovitettu: vain yksi kierto (puhelimesta läppäriksi),
   ei näyttämön kiinnitystä (progressi laatikon paikasta kuten ajo7), läppärin ruudun kuvasuhde = rekrytoijan videon 1600 / 940,
   sisältö HTML-kerroksina (videot), rajat = oma laatikko. Vähennetty liike: ei kääntöä, ristihäivytys puhelimesta läppäriin. */
(function(){
  var box=document.querySelector('#rekrytoijan-polku .ht-kaanto'); if(!box)return;
  var alue=box.querySelector('.ht-kaanto-alue'), shadow=alue.querySelector('.ht-morph-varjo'), main=osat(alue.querySelector('.ht-morph')), kopio=null;
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  var D=null, G=null, raf=0, st={};
  var zoomDirty=false, zoomT=0;
  function pinchOn(){var vv=window.visualViewport; return !!(vv&&Math.abs(vv.scale-1)>0.02);}
  function osat(w){return {w:w, svg:w.querySelectorAll('.ht-morph-svg'), fr:w.querySelector('.ht-morph-kehys'), scr:w.querySelector('.ht-morph-ruutu'), base:w.querySelector('.ht-morph-pohja'),
    cam:w.querySelector('.ht-morph-kamera'), hak:w.querySelector('.ht-morph-hakija'), rek:w.querySelector('.ht-morph-rekry'), kr:w.querySelector('.ht-morph-kaanto')}}
  function cl(x){return x<0?0:x>1?1:x}
  function seg(p,a,b){return cl((p-a)/(b-a))}
  function sm(t){return t*t*(3-2*t)}
  var RA=.3;
  function rp(t){return t<=RA?(t-RA/Math.PI*Math.sin(Math.PI*t/RA))/2:RA/2+(t-RA)}
  function eio(t){t=cl(t);var A=1-RA;return t<=.5?rp(t)/A:1-rp(1-t)/A}
  function L(a,b,t){return a+(b-a)*t}
  function f1(x){return Math.round(x*10)/10}
  function rr(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));
    return 'M'+f1(x+r)+' '+f1(y)+'H'+f1(x+w-r)+'A'+f1(r)+' '+f1(r)+' 0 0 1 '+f1(x+w)+' '+f1(y+r)+'V'+f1(y+h-r)+'A'+f1(r)+' '+f1(r)+' 0 0 1 '+f1(x+w-r)+' '+f1(y+h)+'H'+f1(x+r)+'A'+f1(r)+' '+f1(r)+' 0 0 1 '+f1(x)+' '+f1(y+h-r)+'V'+f1(y+r)+'A'+f1(r)+' '+f1(r)+' 0 0 1 '+f1(x+r)+' '+f1(y)+'Z'}
  /* Laitteiden mitat paikallisessa koordinaatistossa (pk.js measure). Läppäri on paikallisesti -90 astetta käännetty:
     paikallinen oikea reuna = ruudun yläreuna (kamera), vasen reuna = alareuna (leuka ja pohjaosa).
     Sovitus: läppärin ruudun korkeus .956 * Wl * 940 / 1600 (lähteessä .625), jotta ruutu on videon kuvasuhteessa. */
  var VS=940/1600;
  function measure(){
    var cw=alue.clientWidth, ch=alue.clientHeight; if(!cw||!ch){D=null;return}
    for(var i=0;i<main.svg.length;i++)main.svg[i].setAttribute('viewBox',(-cw/2)+' '+(-ch/2)+' '+cw+' '+ch);
    if(kopio)for(var j=0;j<kopio.svg.length;j++)kopio.svg[j].setAttribute('viewBox',(-cw/2)+' '+(-ch/2)+' '+cw+' '+ch);
    var Hp=Math.min(.92*ch,1.6*cw), Wp=Hp/2.075, bp=.04*Wp;
    var Wl=Math.min(.86*cw,.9*ch/.69), bs=.022*Wl, chin=.04*Wl, Hl=.956*Wl*VS+bs+chin;
    D={cw:cw,ch:ch,
      P:{w:Wp,h:Hp,b:[bp,bp,bp,bp],r:.155*Wp,cw:.30*Wp,chh:.034*Hp,ins:bp+.033*Hp},
      Lp:{w:Hl,h:Wl,b:[bs,bs,bs,chin],r:.022*Wl,cw:Math.max(4,.008*Wl),chh:Math.max(4,.008*Wl),ins:bs/2,T:.034*Wl}};
    D.lim={l:cw/2, r:cw/2, t:ch/2, b:ch/2};
  }
  function fitK(R,th,ty){var c=Math.cos(th*Math.PI/180), s=Math.sin(th*Math.PI/180), x1=0,x2=0,y1=0,y2=0, k=1, lim=D.lim;
    for(var i=0;i<R.length;i++){var q=R[i];for(var j=0;j<4;j++){var x=j&1?q[2]:q[0], y=j&2?q[3]:q[1], X=x*c-y*s, Y=x*s+y*c+ty;
      if(X<x1)x1=X; if(X>x2)x2=X; if(Y<y1)y1=Y; if(Y>y2)y2=Y;}}
    if(!lim)return 1;
    if(x1<0)k=Math.min(k,lim.l/-x1); if(x2>0)k=Math.min(k,lim.r/x2); if(y1<0)k=Math.min(k,lim.t/-y1); if(y2>0)k=Math.min(k,lim.b/y2);
    return k>0&&k<1?k:1}
  function mix(A,B,t,k){var o={w:L(A.w,B.w,t),h:L(A.h,B.h,t),r:L(A.r,B.r,t),b:[],cw:L(A.cw,B.cw,k),chh:L(A.chh,B.chh,k),ins:L(A.ins,B.ins,t)};
    for(var i=0;i<4;i++)o.b[i]=L(A.b[i],B.b[i],t); return o}
  /* geo: laatikon paikka dokumentissa (ajo7). Kääntö alkaa, kun laatikon keskikohta on 92 %:n korkeudella näkymästä, ja päättyy 67 %:n korkeudella, joten läppäri on valmis ennen kuin #rekrytoijan-polku-ankkuri laskeutuu. */
  function geo(){if(pinchOn()){zoomDirty=true;return;} var y=window.pageYOffset||document.documentElement.scrollTop||0, r=alue.getBoundingClientRect(), vh=window.innerHeight;
    G={top:r.top+r.height/2+y-vh*.92, span:vh*.25, w:alue.offsetWidth, h:alue.offsetHeight, dH:document.documentElement.scrollHeight}}
  function stale(){return !G||alue.offsetWidth!==G.w||alue.offsetHeight!==G.h||document.documentElement.scrollHeight!==G.dH}
  function scrollPos(){var y=window.scrollY; if(typeof y!=='number'||!isFinite(y))y=window.pageYOffset||0;
    var max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight); return y<0?0:y>max?max:y}
  function progress(){if(stale()){geo();measure();} if(!(G.span>0))return 1; var p=(scrollPos()-G.top)/G.span; return isFinite(p)?cl(p):1}
  function sijoita(el,x,y,w,h,r){el.style.left=(D.cw/2+x).toFixed(2)+'px'; el.style.top=(D.ch/2+y).toFixed(2)+'px'; el.style.width=w.toFixed(2)+'px'; el.style.height=h.toFixed(2)+'px'; el.style.borderRadius=r.toFixed(2)+'px'}
  /* Yksi laitteen tila (pk.js frame, ensimmäinen kierto). Progressi p (0 ja 1 välillä) vastaa lähteen jaksoa q = .14 ja .30 välillä:
     kierto ja muodon muutos q .14 ja .28 välillä, läppärin pohjaosa q .26 ja .30 välillä, sisällön häivytys kierron ensimmäisellä ja viimeisellä 8 %:lla. */
  function piirra(M,p,kaanna){
    var q=.14+.16*p, t1=seg(q,.14,.28), m1=eio(t1), s=mix(D.P,D.Lp,m1,sm(seg(m1,0,.7))), th=kaanna?-90*m1:0, op=[0,0], co, side;
    op[0]=1-sm(seg(t1,0,.08)); op[1]=sm(seg(t1,.92,1));
    side=t1<.5?0:1; co=t1<.5?op[0]:op[1];
    /* ajo8b: videoiden ajoitus mallin oma (hakijan video häivyy kierron ensimmäisellä 8 %:lla, rekrytoijan video tulee viimeisellä 8 %:lla eli
       läppärin muodon kohdalla, progressi .805 ja .875 välillä). Poikkeama mallista: ruutu on välivaiheessa tumma (#0B2A5B, sivun --navy),
       mallissa ja ajo8:ssa vaalea. Väri on index.html:n ruutupolussa ja hallatalent-kaanto_v1.css:n .ht-morph-sis-säännössä. */
    var ex=sm(seg(q,.26,.30))*(1-sm(seg(q,.40,.43)));
    var w=s.w, h=s.h, b=s.b, x0=-w/2, y0=-h/2;
    var T=D.Lp.T*ex, sl=h*(1+.14*ex), E=T;
    var ty=-E/2;
    M.fr.setAttribute('d',rr(x0,y0,w,h,s.r));
    var sx=x0+b[3], sy=y0+b[0], sw=w-b[1]-b[3], sh=h-b[0]-b[2], sr=Math.max(2,s.r-Math.max(b[0],b[1]));
    M.scr.setAttribute('d',rr(sx,sy,sw,sh,sr));
    if(T>.3){M.base.setAttribute('d',rr(x0-T,-sl/2,T+Math.min(8,w*.05),sl,Math.min(T*.9,sl/2))); M.base.style.opacity=cl(ex*3).toFixed(3);}
    else M.base.style.opacity='0';
    var cW=Math.max(s.cw,s.chh), cH=s.chh, cx=side===1?(w/2-s.ins):0, cy=side===1?0:-(h/2-s.ins);
    M.cam.setAttribute('x',f1(cx-cW/2)); M.cam.setAttribute('y',f1(cy-cH/2)); M.cam.setAttribute('width',f1(cW)); M.cam.setAttribute('height',f1(cH)); M.cam.setAttribute('rx',f1(cH/2));
    /* Kameran väri: lähteessä musta ja rgb(36,54,90); sovitettu sivun väreihin #0A1B36 ja #1B5596. */
    var ck=sm(seg(m1,.2,.7)); M.cam.style.fill='rgb('+Math.round(L(10,27,ck))+','+Math.round(L(27,85,ck))+','+Math.round(L(54,150,ck))+')';
    M.cam.style.opacity=co.toFixed(3); M.cam.style.visibility=co>.002?'visible':'hidden';
    /* Sisältö: puhelimen näkymä pystyssä ruudun kokoisena, läppärin näkymä käännettynä 90 astetta (pk.js g1: leveys sh, korkeus sw). */
    sijoita(M.hak,sx,sy,sw,sh,sr); M.hak.style.opacity=op[0].toFixed(3); M.hak.style.visibility=op[0]>.002?'visible':'hidden';
    sijoita(M.rek,sx,sy,sw,sh,sr); M.rek.style.opacity=op[1].toFixed(3); M.rek.style.visibility=op[1]>.002?'visible':'hidden';
    M.kr.style.left=((sw-sh)/2).toFixed(2)+'px'; M.kr.style.top=((sh-sw)/2).toFixed(2)+'px'; M.kr.style.width=sh.toFixed(2)+'px'; M.kr.style.height=sw.toFixed(2)+'px';
    var RB=[[x0,y0,x0+w,y0+h]]; if(T>.3)RB.push([x0-T,-sl/2,x0+Math.min(8,w*.05),sl/2]);
    var kf=fitK(RB,th,ty);
    M.w.style.transform='translate3d(0,'+(ty*kf).toFixed(2)+'px,0) rotateZ('+th.toFixed(2)+'deg)'+(kf<1?' scale('+kf.toFixed(4)+')':'');
    return {p:p,q:q,t1:t1,m1:m1,th:th,k:kf,ex:ex,op:op.slice(),w:w,h:h,ty:ty,E:E,sw:sw,sh:sh}
  }
  function frame(){
    raf=0; if(!D){measure(); if(!D)return;}
    var p=progress(), rm=mq.matches, r;
    if(!rm){
      if(kopio)kopio.w.style.display='none';
      main.w.style.opacity='';
      r=piirra(main,p,true); r.g=null;
      var th=r.th, ow=Math.abs(r.w*Math.cos(th*Math.PI/180))+Math.abs(r.h*Math.sin(th*Math.PI/180)), oh=Math.abs(r.w*Math.sin(th*Math.PI/180))+Math.abs(r.h*Math.cos(th*Math.PI/180));
      shadow.style.transform='translate3d(0,'+f1((oh/2+r.E/2)*r.k)+'px,0) scale('+(ow*r.k/100).toFixed(3)+',1)';
    }else{
      /* Vähennetty liike: ei kääntöä. Puhelin (alkutila) ja läppäri (lopputila, paikallaan) päällekkäin, ristihäivytys vierityksen mukaan. */
      if(!kopio){var c=main.w.cloneNode(true); [].forEach.call(c.querySelectorAll('video,defs'),function(v){v.parentNode.removeChild(v)}); c.setAttribute('aria-hidden','true'); main.w.parentNode.appendChild(c); kopio=osat(c); measure();}
      kopio.w.style.display='';
      var g=sm(seg(p,.35,.75));
      r=piirra(main,0,true); piirra(kopio,1,true);
      main.w.style.opacity=(1-g).toFixed(3); kopio.w.style.opacity=g.toFixed(3); r.g=g; r.p=p;
    }
    st=r;
  }
  function req(){if(!raf)raf=requestAnimationFrame(frame)}
  measure(); geo(); frame();
  function resetMitat(){if(pinchOn()){zoomDirty=true;return;} geo();measure();req();}
  function onZoomResize(){
    if(pinchOn()){zoomDirty=true;return;}
    if(zoomDirty){clearTimeout(zoomT);zoomT=setTimeout(function(){zoomDirty=false;resetMitat();},150);return;}
    resetMitat();
  }
  window.addEventListener('scroll',req,{passive:true});
  window.addEventListener('resize',onZoomResize);
  window.addEventListener('orientationchange',function(){setTimeout(resetMitat,250)});
  window.addEventListener('load',resetMitat);
  if(window.visualViewport)window.visualViewport.addEventListener('resize',onZoomResize);
  if('ResizeObserver' in window){var lastBH=0;new ResizeObserver(function(){var h=document.body.offsetHeight; if(h!==lastBH){lastBH=h;geo();measure();req();}}).observe(document.body);}
  if(mq.addEventListener)mq.addEventListener('change',function(){geo();measure();req()});
  window.htKaanto={tila:function(){return st}, geo:function(){geo();return G}, piirra:function(){frame();return st}, D:function(){return D}};
})();
