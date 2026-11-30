/* HallaTalent ajo7: kohtaavien polkujen piirto vaiheittain. Polut-js:n IntersectionObserver lisää luokat anim ja nakyy kuten hallabit.fi #yhteys (ennallaan).
   Tämä asettaa viiveet: hakija ja rekrytoija vuorotellen ylhäältä alas, sitten paluuviivat; kohtaamisen hetki --vp-kohtaaminen käynnistää ilotulituksen.
   Nuolenkärjille asetetaan --vp-karki-viive ja --vp-karki-kesto samaan suhteeseen kuin hallabit.fi #yhteys (kärki 100 ms ennen viivan loppua, kesto 250 ms).
   Ilotulitus kerran per sivulataus: sen jälkeen luokka vp-ilo-ohi piilottaa efektin pysyvästi. Vähennetty liike: ei piirtoa eikä efektiä. */
(function(){
  var v=document.querySelector('.ht-kohtaavat .vp'); if(!v)return;
  var VIIVA=1200, VALI=350, PALUU=2000, LIMITYS=350, ILO=3000;
  var aika={};
  [].forEach.call(v.querySelectorAll('svg.vp-svg'),function(svg){
    var h=[], r=[], p=[];
    [].forEach.call(svg.querySelectorAll('.vp-viiva'),function(e){ if(e.classList.contains('vp-paluu'))p.push(e); else (e.getAttribute('stroke')==='#0B2A5B'?h:r).push(e); });
    var y=function(e){return parseFloat((e.getAttribute('d').split(',')[1])||0)};
    h.sort(function(a,b){return y(a)-y(b)}); r.sort(function(a,b){return y(a)-y(b)});
    var t=0, n=Math.max(h.length,r.length), loppu=0;
    for(var i=0;i<n;i++){[h[i],r[i]].forEach(function(e){ if(!e)return; e.style.setProperty('--vp-viive',t+'ms'); e.style.setProperty('--vp-kesto',VIIVA+'ms'); loppu=t+VIIVA; t+=VALI; });}
    var pa=Math.max(0,loppu-LIMITYS);
    p.forEach(function(e){ e.style.setProperty('--vp-viive',pa+'ms'); e.style.setProperty('--vp-kesto',PALUU+'ms'); });
    var KARKI_ENNAKKO=100, KARKI_KESTO=250;
    [].forEach.call(svg.querySelectorAll('.vp-viiva'),function(e){
      var k=e.nextElementSibling;
      if(!k||!k.classList.contains('vp-karki'))return;
      var viive=parseFloat(e.style.getPropertyValue('--vp-viive'))||0;
      var kesto=parseFloat(e.style.getPropertyValue('--vp-kesto'))||VIIVA;
      k.style.setProperty('--vp-karki-viive',Math.max(0,viive+kesto-KARKI_ENNAKKO)+'ms');
      k.style.setProperty('--vp-karki-kesto',KARKI_KESTO+'ms');
    });
    var kohtaaminen=pa+PALUU;
    svg.style.setProperty('--vp-kohtaaminen',kohtaaminen+'ms');
    aika[svg.classList.contains('vp-mob')?'mob':'desk']={viivat:n*2, viimeinen_viiva_valmis:loppu, paluu_alkaa:pa, kohtaaminen:kohtaaminen, ilo_loppuu:kohtaaminen+ILO};
  });
  var kerrat=0;
  window.htKohtaavat={aika:aika, kerrat:function(){return kerrat}};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  function kaynnisty(){ if(kerrat||!v.classList.contains('nakyy'))return; kerrat++;
    var m=0; for(var k in aika)m=Math.max(m,aika[k].ilo_loppuu);
    setTimeout(function(){v.classList.add('vp-ilo-ohi');},m+200); }
  if(window.MutationObserver)new MutationObserver(kaynnisty).observe(v,{attributes:true,attributeFilter:['class']});
  kaynnisty();
})();
