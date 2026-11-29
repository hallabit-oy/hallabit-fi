/* HallaTalent roolipolut ajo6: vaiheiden vaakakaruselli. Kopio Työpaikat-karusellin tpKaruselli-funktiosta sellaisenaan; poistettu vain kortin napautus (vaiheissa ainoa linkki on Lue lisää). Lisätty nuolipainikkeet ja näppäimet saman demon ohjauksesta. */
(function(){
  function tpVahennetty() {
    return (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!(window.khVaihto && window.khVaihto.reduce && window.khVaihto.reduce());
  }
  function tpKaruselli(el) {
    el.setAttribute('data-valmis', '1');
    const raide = el.querySelector('.tp-raide');
    const pisteet = [...el.querySelectorAll('.tp-piste')];
    const n = pisteet.length;
    if (n > 1 && !raide.querySelector('[data-tp-klooni]')) {
      const oikeat = [...raide.querySelectorAll('.tp-kortti')];
      const eka = oikeat[0].cloneNode(true);
      const vika = oikeat[oikeat.length - 1].cloneNode(true);
      [eka, vika].forEach(k => {
        k.setAttribute('data-tp-klooni', '1');
        k.setAttribute('aria-hidden', 'true');
        k.setAttribute('inert', '');
        k.querySelectorAll('a,button,[tabindex]').forEach(x => x.setAttribute('tabindex', '-1'));
      });
      raide.insertBefore(vika, oikeat[0]);
      raide.appendChild(eka);
    }
    const kortit = [...raide.querySelectorAll('.tp-kortti')];
    let nyt = 0, hypataan = false, sormi = false;
    const askel = () => kortit.length > 1 ? kortit[1].offsetLeft - kortit[0].offsetLeft : raide.clientWidth;
    const todellinen = pos => n <= 1 ? 0 : (pos <= 0 ? n - 1 : (pos >= n + 1 ? 0 : pos - 1));
    const merkitse = i => { nyt = i; pisteet.forEach((p, k) => k === i ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current')); };
    const sijainti = () => {
      const a = askel();
      return a ? Math.max(0, Math.min(kortit.length - 1, Math.round(raide.scrollLeft / a))) : 0;
    };
    const vierita = (pos, pehmea) => {
      raide.scrollTo({left: pos * askel(), behavior: pehmea && !tpVahennetty() ? 'smooth' : 'auto'});
    };
    const hyppaa = pos => {
      hypataan = true;
      const snap = raide.style.scrollSnapType;
      raide.style.scrollSnapType = 'none';
      vierita(pos, false);
      void raide.offsetWidth;
      raide.style.scrollSnapType = snap;
      merkitse(todellinen(pos));
      requestAnimationFrame(() => { hypataan = false; });
    };
    const mene = (i, pehmea) => {
      i = (i + n) % n;
      vierita(n > 1 ? i + 1 : 0, pehmea);
      merkitse(i);
    };
    const tasaa = () => {
      if (hypataan || n <= 1 || sormi) return;
      const pos = sijainti();
      merkitse(todellinen(pos));
      if (pos === 0) hyppaa(n);
      else if (pos === n + 1) hyppaa(1);
    };
    pisteet.forEach((p, i) => p.addEventListener('click', () => { mene(i, true); }));
    let vt = null;
    raide.addEventListener('scroll', () => {
      if (hypataan) return;
      merkitse(todellinen(sijainti()));
      if (sormi) return;
      clearTimeout(vt);
      vt = setTimeout(tasaa, 80);
    }, {passive:true});
    let alku = null;
    raide.addEventListener('pointerdown', e => { sormi = true; alku = [e.clientX, e.clientY]; }, {passive:true});
    const paataSormi = () => { sormi = false; tasaa(); };
    raide.addEventListener('pointerup', paataSormi, {passive:true});
    raide.addEventListener('pointercancel', paataSormi, {passive:true});
    if (tpVahennetty()) raide.style.scrollBehavior = 'auto';
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const paivita = () => { raide.style.scrollBehavior = mq.matches || tpVahennetty() ? 'auto' : ''; };
      if (mq.addEventListener) mq.addEventListener('change', paivita);
    }
    const asetaAlku = () => {
      if (n > 1) {
        const a = askel();
        if (!a) { requestAnimationFrame(asetaAlku); return; }
        raide.scrollTo({left: a, behavior: 'auto'});
        merkitse(0);
      } else merkitse(0);
    };
    asetaAlku();
  }
  /* Nuolet: kytkeNuolet sellaisenaan. Askel viimeisestä eteenpäin vierii kloonikorttiin, jonka jälkeen tasaa hyppää ensimmäiseen. */
  function kytkeNuolet(o, askel){
    o.addEventListener('click', function(ev){
      var b = ev.target.closest && ev.target.closest('.kh-nuoli'); if (!b) return;
      ev.preventDefault();
      askel(b.getAttribute('data-suunta') === 'ed' ? -1 : 1, b);
    });
    o.addEventListener('keydown', function(ev){
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      var b = ev.target.closest && ev.target.closest('.kh-nuoli'); if (!b) return;
      ev.preventDefault();
      askel(ev.key === 'ArrowLeft' ? -1 : 1, b);
    });
  }
  function tpPisteet(el){ return [].slice.call(el.querySelectorAll('.tp-piste')); }
  function tpNyt(pts){ for(var i=0;i<pts.length;i++) if(pts[i].getAttribute('aria-current')==='true') return i; return 0; }
  function kytke(el){
    tpKaruselli(el);
    var raide = el.querySelector('.tp-raide'), ryhma = el.querySelector('.tp-pisteet'), o = el.querySelector('.kh-ohjaus');
    var askel = function(d){
      var pts = tpPisteet(el), n = pts.length; if (n < 2) return;
      var i = tpNyt(pts), kortit = raide.querySelectorAll('.tp-kortti');
      var a = kortit.length > 1 ? kortit[1].offsetLeft - kortit[0].offsetLeft : raide.clientWidth;
      var t = ((i + d) % n + n) % n;
      var pos = (i === n - 1 && d === 1) ? n + 1 : ((i === 0 && d === -1) ? 0 : t + 1);
      raide.scrollTo({left: pos * a, behavior: tpVahennetty() ? 'auto' : 'smooth'});
      pts.forEach(function(p, k){ if (k === t) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    };
    if (o) kytkeNuolet(o, askel);
    if (ryhma) ryhma.addEventListener('keydown', function(ev){
      var b = ev.target && ev.target.closest && ev.target.closest('.tp-piste');
      if (!b) return;
      var pts = tpPisteet(el), n = pts.length; if (n < 2) return;
      var i = pts.indexOf(b), t;
      if (ev.key === 'ArrowRight') t = (i + 1) % n;
      else if (ev.key === 'ArrowLeft') t = (i - 1 + n) % n;
      else if (ev.key === 'Home') t = 0;
      else if (ev.key === 'End') t = n - 1;
      else return;
      ev.preventDefault();
      pts[t].click(); pts[t].focus({preventScroll:true});
    });
    if (raide) raide.addEventListener('keydown', function(ev){
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      askel(ev.key === 'ArrowRight' ? 1 : -1);
    });
  }
  [].slice.call(document.querySelectorAll('.ht-kar-osio .tp-karuselli')).forEach(kytke);
  window.htKaruselli = {askel: function(osio, d){ var el = document.querySelector(osio + ' .tp-karuselli'); if (el) el.querySelector('.kh-nuoli[data-suunta="' + (d < 0 ? 'ed' : 'se') + '"]').click(); }};
})();
