/*
HallaBit aalto v5, 30.11.2026. Luonnos, go: ei vielä.
Pohja: hallabit-aalto_v4.js sellaisenaan. v5-muutokset (Villen päätös 30.11.2026 klo 9.22 ja 9.23):
- aaltovyöhykkeiden (.v4-vyohyke) CSS-animaatio pysähtyy ruudun ulkopuolella: IntersectionObserver asettaa
  luokan .hb5-tauko (animation-play-state: paused, will-change: auto, hallabit-aalto_v5.css)
- koodisade piirretään vain sisältöalueen levyiseen kankaaseen (leveys ja häivytys hallabit-aalto_v5.css).
  Sarakkeet, siemen ja alareunan utuaalto lasketaan edelleen koko vyöhykkeen leveydestä kuten v4:ssä, ja kangas
  näyttää niistä keskikohdan, joten sade näyttää sisällön kohdalla samalta kuin v4:ssä.
- v5c: alareunan utu piirretään omaan koko levyiseen kankaaseen (canvas.hb5-utu sateen päällä), joten utu ei katoa
  sivuilta. Utu animoituu kuten v4:ssä (piirraUtu sellaisenaan), mutta kangas kattaa vain vyöhykkeen alaosan
  (UTU_YLA), puskuri on puolella resoluutiolla (UTU_SKAALA) ja utu päivitetään enintään 8 kertaa sekunnissa
  (UTU_HZ). Utun liike on hidas (vaihe 0,21 ja 0,17 rad/s), joten päivitystiheys ei näy.
v4:n alkuperäinen kuvaus:
Pystysuora koodisade utuaallon sisällä, ylhäältä alas. Ei ulkoisia riippuvuuksia.
- kaksi syvyystasoa: taaempi himmeä pienempi merkistö ja etummainen terävämpi
- jokaisella jonolla kirkas jäänvalkoinen kärkimerkki ja tasaisesti hiipuva häntä
- merkit pysyvät sarakkeen riveillä ja vaihtuvat välillä, kärki liukuu portaattomasti
- sade syttyy navy-yläreunasta ja liukenee alareunan aaltomaiseen utuun
- prefers-reduced-motion: reduce piirtää yhden pysäytyskuvan, ei animaatiosilmukkaa
- v4 (Ville 27.11.2026 klo 22.05): ylä- ja alareunassa merkit tulevat esiin ja liukenevat pehmeästi sumeina.
  Jokainen merkki jaetaan kahdelle kankaalle: terävälle ja sen alla olevalle sumealle (CSS blur).
  Osuus sumealle kasvaa yläreunaa ja alareunan aaltoutua kohti, joten merkki tarkentuu tullessaan ja sumenee lähtiessään.
- v7c (27.11.2026, HAL-26): kaikki canvas.hb4-sade-kankaat alustetaan (querySelectorAll), jokaisella oma
  IntersectionObserver ja oma .hb4-sade-sumea-sisarkangas. Vyöhykekohtaiset asetukset canvas-elementin data-attribuuteista:
  data-utu="r,g,b;r,g,b;r,g,b" (alareunan utuliuku, oletus vaalea #EEF4FB kuten ennen) ja data-siemen (eri sadekuvio).
  prefers-reduced-motion: reduce pysäyttää kaikki vyöhykkeet.
*/
(function () {
  'use strict';
  /* v5: aaltojen tauko ruudun ulkopuolella, sama rootMargin kuin sateen observerilla */
  if ('IntersectionObserver' in window) {
    var vyo = document.querySelectorAll('.v4-vyohyke');
    if (vyo.length) {
      var vio = new IntersectionObserver(function (ent) {
        for (var k = 0; k < ent.length; k++) ent[k].target.classList.toggle('hb5-tauko', !ent[k].isIntersecting);
      }, { rootMargin: '120px 0px' });
      for (var v = 0; v < vyo.length; v++) vio.observe(vyo[v]);
    }
  }
  var kankaat = document.querySelectorAll('canvas.hb4-sade');
  if (!kankaat.length || !window.requestAnimationFrame) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var TAU = Math.PI * 2;
  var FONTTI = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", "DejaVu Sans Mono", monospace';
  var MERKIT = '01010101010101010101' + '0123456789ABCDEF' + '{}[]<>/=+*;:#';
  /* v5c: utukankaan yläreuna osuutena vyöhykkeen korkeudesta (utu alkaa aikaisintaan H * 0.49, liuku H * 0.45),
     puskurin skaala ja päivitystiheys. hallabit-aalto_v5.css .hb5-utu käyttää samaa 45 %:n yläreunaa. */
  var UTU_YLA = 0.45, UTU_SKAALA = 0.5, UTU_HZ = 8;

  function satunnainen(siemen) {
    var a = siemen >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function sstep(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  /* koko px, rako = sarakeväli, rivi = rivikorkeus, v = nopeus px/s, hanta = hännän pituus riveinä */
  var TASOT = [
    { koko: 10, rako: 12, rivi: 12, v: [22, 40], hanta: [8, 16], a: 0.36, karki: [188, 218, 250], vari: [92, 144, 206], tasa: [66, 114, 180] },
    { koko: 12, rako: 17, rivi: 15, v: [38, 70], hanta: [9, 19], a: 0.64, karki: [214, 234, 254], vari: [118, 176, 236], tasa: [78, 132, 200] },
    { koko: 15, rako: 23, rivi: 18, v: [60, 115], hanta: [12, 24], a: 1.0, karki: [246, 251, 255], vari: [156, 208, 255], tasa: [92, 152, 222] }
  ];

  function Sade(kangas) {
    this.c = kangas; this.ctx = kangas.getContext('2d');
    /* v4: sumea sisarkangas terävän alle */
    var su = document.createElement('canvas');
    su.className = 'hb4-sade hb4-sade-sumea';
    su.setAttribute('aria-hidden', 'true');
    kangas.parentNode.insertBefore(su, kangas);
    this.cs = su; this.ctxS = su.getContext('2d');
    /* v5c: utukangas sateen päälle, koko vyöhykkeen levyinen */
    var uk = document.createElement('canvas');
    uk.className = 'hb5-utu';
    uk.setAttribute('aria-hidden', 'true');
    kangas.parentNode.insertBefore(uk, kangas.nextSibling);
    this.cu = uk; this.ctxU = uk.getContext('2d'); this.utuT = -1;
    this.W = 0; this.H = 0; this.dpr = 0; this.tasot = []; this.nakyy = true; this.kaynnissa = false;
    this.Wv = 0; this.ox = 0; /* v5: vyöhykkeen leveys ja kankaan vasen reuna vyöhykkeessä */
    /* v7c: vyöhykekohtainen utuväri ja siemen */
    this.utu = ['rgb(214,231,248)', 'rgb(230,239,250)', 'rgb(238,244,251)'];
    var du = kangas.getAttribute('data-utu');
    if (du) { var osat = du.split(';'); if (osat.length === 3) this.utu = osat.map(function (x) { return 'rgb(' + x.trim() + ')'; }); }
    this.siemen = parseInt(kangas.getAttribute('data-siemen') || '0', 10) || 0;
    var self = this;
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(function (ent) {
        for (var i = 0; i < ent.length; i++) { self.nakyy = ent[i].isIntersecting; }
        self.paivita();
      }, { rootMargin: '120px 0px' });
      this.io.observe(kangas);
    }
  }
  Sade.prototype.rakenna = function () {
    var rect = this.c.getBoundingClientRect();
    var W = Math.max(1, Math.round(rect.width)), H = Math.max(1, Math.round(rect.height));
    /* v5: sarakkeet ja siemen koko vyöhykkeen leveydestä kuten v4:ssä */
    var vr = this.c.parentNode.getBoundingClientRect();
    var Wv = Math.max(W, Math.round(vr.width)), ox = Math.round(rect.left - vr.left);
    /* Zoomin aikana (visualViewport.scale !== 1) ei mitata: getBoundingClientRect voi olla visuaalisessa
       koordinaatistossa. Kun mittakaava palaa yhteen, rakenna ajetaan uudelleen (alla zoomista). */
    if (window.visualViewport && Math.abs(window.visualViewport.scale - 1) > 0.02) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (W === this.W && H === this.H && Wv === this.Wv && ox === this.ox && dpr === this.dpr) return false;
    this.W = W; this.H = H; this.Wv = Wv; this.ox = ox; this.dpr = dpr;
    this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cs.width = this.c.width; this.cs.height = this.c.height;
    this.ctxS.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* v5c: utukangas vyöhykkeen koordinaateissa, alkaa korkeudelta H * UTU_YLA */
    var us = dpr * UTU_SKAALA;
    this.cu.width = Math.max(1, Math.round(Wv * us)); this.cu.height = Math.max(1, Math.round(H * (1 - UTU_YLA) * us));
    this.ctxU.setTransform(us, 0, 0, us, 0, -H * UTU_YLA * us);
    this.utuT = -1;
    var r = satunnainen(4049 + Wv + this.siemen);
    this.r = r;
    this.tasot = [];
    for (var ti = 0; ti < TASOT.length; ti++) {
      var T = TASOT[ti], n = Math.ceil(Wv / T.rako) + 1, sar = [];
      var rivit = Math.ceil(H / T.rivi) + 3;
      for (var i = 0; i < n; i++) {
        var s = {
          x: (i + [0.2, 0.55, 0.4][ti]) * T.rako,
          siirto: r() * T.rivi,
          merkit: new Uint8Array(rivit),
          rivit: rivit
        };
        for (var q = 0; q < rivit; q++) s.merkit[q] = (r() * MERKIT.length) | 0;
        this.uusiJono(s, T, true);
        /* v5: vain kankaan kohdalla olevat sarakkeet piirretään, x kankaan koordinaateissa */
        s.x -= ox;
        if (s.x >= -T.rako && s.x <= W + T.rako) sar.push(s);
      }
      this.tasot.push({ T: T, sar: sar });
    }
    return true;
  };
  Sade.prototype.uusiJono = function (s, T, alku) {
    var r = this.r, H = this.H;
    s.v = T.v[0] + r() * (T.v[1] - T.v[0]);
    s.hanta = Math.round(T.hanta[0] + r() * (T.hanta[1] - T.hanta[0]));
    s.y = alku ? (r() * (H * 1.5 + s.hanta * T.rivi) - H * 0.4) : -(r() * H * 0.35) - T.rivi;
    s.viimeRivi = Math.floor((s.y - s.siirto) / T.rivi);
  };
  /* Alareunan aaltomainen uturaja: sade liukenee tähän, utu peittää sen alle */
  Sade.prototype.utuRaja = function (x, t) {
    var H = this.H, W = this.Wv; /* v5: aallon pituus vyöhykkeen leveydestä, x vyöhykkeen koordinaateissa (v5c) */
    var l1 = Math.max(W * 0.9, 560), l2 = Math.max(W * 0.38, 260);
    return H * (0.70 + 0.055 * Math.sin(TAU * x / l1 + 0.9 + t * 0.21) + 0.032 * Math.sin(TAU * x / l2 + 2.3 - t * 0.17));
  };
  Sade.prototype.piirraUtu = function (t) {
    var ctx = this.ctxU, W = this.Wv, H = this.H, N = 36, leveys = Math.max(52, H * 0.22), aste = 20; /* v5c: oma kangas, koko vyöhyke */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.cu.width, this.cu.height); ctx.restore();
    var pisteet = [];
    for (var x = -aste; x <= W + aste; x += aste) pisteet.push([x, this.utuRaja(x, t) + H * 0.02]);
    var g = ctx.createLinearGradient(0, H * 0.45, 0, H);
    g.addColorStop(0, this.utu[0]);
    g.addColorStop(0.6, this.utu[1]);
    g.addColorStop(1, this.utu[2]);
    ctx.fillStyle = g;
    var edellinen = 0;
    for (var k = 1; k <= N; k++) {
      var C = sstep(0, 1, k / N), a = (C - edellinen) / (1 - edellinen);
      edellinen = C;
      var dy = -leveys * 0.65 + (k / N) * leveys;
      ctx.globalAlpha = Math.min(1, a);
      ctx.beginPath();
      ctx.moveTo(pisteet[0][0], pisteet[0][1] + dy);
      for (var i = 1; i < pisteet.length - 1; i++) {
        var mx = (pisteet[i][0] + pisteet[i + 1][0]) / 2, my = (pisteet[i][1] + pisteet[i + 1][1]) / 2 + dy;
        ctx.quadraticCurveTo(pisteet[i][0], pisteet[i][1] + dy, mx, my);
      }
      ctx.lineTo(W + aste, H + 2); ctx.lineTo(-aste, H + 2); ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  Sade.prototype.piirra = function (t, dt) {
    var ctx = this.ctx, W = this.W, H = this.H, r = this.r;
    var cs = this.ctxS;
    ctx.clearRect(0, 0, W, H); cs.clearRect(0, 0, W, H);
    ctx.textAlign = cs.textAlign = 'center';
    ctx.textBaseline = cs.textBaseline = 'middle';
    for (var ti = 0; ti < this.tasot.length; ti++) {
      var taso = this.tasot[ti], T = taso.T;
      ctx.font = cs.font = (ti === 2 ? '500 ' : '400 ') + T.koko + 'px ' + FONTTI;
      for (var c = 0; c < taso.sar.length; c++) {
        var s = taso.sar[c];
        if (dt > 0) {
          s.y += s.v * dt;
          var nyt = Math.floor((s.y - s.siirto) / T.rivi);
          while (s.viimeRivi < nyt) {
            s.viimeRivi++;
            if (s.viimeRivi >= 0 && s.viimeRivi < s.rivit) s.merkit[s.viimeRivi] = (r() * MERKIT.length) | 0;
          }
          if (r() < dt * 2.2) {
            var mr = nyt - 1 - ((r() * s.hanta) | 0);
            if (mr >= 0 && mr < s.rivit) s.merkit[mr] = (r() * MERKIT.length) | 0;
          }
          if (s.y - s.hanta * T.rivi > H + T.rivi) this.uusiJono(s, T, false);
        }
        var raja = this.utuRaja(s.x + this.ox, t); /* v5c: vyöhykkeen koordinaatit */
        var karkiRivi = Math.floor((s.y - s.siirto) / T.rivi);
        for (var h = 0; h <= s.hanta + 1; h++) {
          var rivi = karkiRivi - h;
          if (rivi < 0 || rivi >= s.rivit) continue;
          var y = rivi * T.rivi + s.siirto + T.rivi * 0.5;
          if (y < -T.rivi || y > H + T.rivi) continue;
          var ika = (s.y - s.siirto - rivi * T.rivi) / T.rivi;
          var hanta = 1 - ika / (s.hanta + 1);
          if (hanta <= 0) continue;
          var verho = sstep(H * 0.01, H * 0.27, y) * (1 - sstep(raja - H * 0.26, raja + H * 0.03, y));
          /* sumeus 0..1: yläreunan 25 %:n vyöhyke ja alareunan aaltoudun edessä oleva vyöhyke */
          var sumeus = Math.max(1 - sstep(H * 0.05, H * 0.27, y), sstep(raja - H * 0.30, raja - H * 0.04, y));
          var al = T.a * Math.pow(hanta, 1.5) * verho;
          if (al < 0.012) continue;
          var col;
          if (ika < 1) { col = T.karki; al = T.a * verho * Math.min(1, 0.35 + ika); }
          else if (ika < 2.2) { var u = (ika - 1) / 1.2; col = [T.karki[0] + (T.vari[0] - T.karki[0]) * u, T.karki[1] + (T.vari[1] - T.karki[1]) * u, T.karki[2] + (T.vari[2] - T.karki[2]) * u]; }
          else { var w = Math.min(1, (ika - 2.2) / (s.hanta * 0.6)); col = [T.vari[0] + (T.tasa[0] - T.vari[0]) * w, T.vari[1] + (T.tasa[1] - T.vari[1]) * w, T.vari[2] + (T.tasa[2] - T.vari[2]) * w]; }
          var rgb = 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',', mk = MERKIT.charAt(s.merkit[rivi]);
          var aT = al * (1 - sumeus), aS = al * Math.min(1, sumeus * 1.15);
          if (aT > 0.012) { ctx.fillStyle = rgb + aT.toFixed(3) + ')'; ctx.fillText(mk, s.x, y); }
          if (aS > 0.012) { cs.fillStyle = rgb + aS.toFixed(3) + ')'; cs.fillText(mk, s.x, y); }
        }
      }
    }
    /* v5c: utu omaan kankaaseen enintään UTU_HZ kertaa sekunnissa, aina kun dt = 0 (pysäytyskuva, uusi koko) */
    if (dt === 0 || this.utuT < 0 || t - this.utuT >= 1 / UTU_HZ) { this.piirraUtu(t); this.utuT = t; }
  };
  Sade.prototype.aja = function () {
    var self = this;
    if (this.kaynnissa) return;
    this.kaynnissa = true;
    var edel = 0;
    function askel(ms) {
      if (!self.kaynnissa) return;
      var t = ms / 1000, dt = edel ? Math.min(0.05, t - edel) : 0;
      edel = t;
      self.piirra(t, dt);
      requestAnimationFrame(askel);
    }
    requestAnimationFrame(askel);
  };
  Sade.prototype.paivita = function () {
    var liike = !(mq && mq.matches);
    if (liike && this.nakyy && !document.hidden) this.aja();
    else { this.kaynnissa = false; this.piirra(liike ? performance.now() / 1000 : 0, 0); }
  };

  var sateet = [];
  for (var i = 0; i < kankaat.length; i++) { var s = new Sade(kankaat[i]); s.rakenna(); sateet.push(s); }
  function kaikki() { for (var i = 0; i < sateet.length; i++) sateet[i].paivita(); }
  function sadeUudelleen() {
    for (var i = 0; i < sateet.length; i++) if (sateet[i].rakenna() && !sateet[i].kaynnissa) sateet[i].paivita();
  }
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(sadeUudelleen);
    for (i = 0; i < sateet.length; i++) { ro.observe(sateet[i].c); ro.observe(sateet[i].c.parentNode); } /* v5: myös vyöhyke, koska kankaan leveys voi pysyä samana */
  }
  /* Zoom ja devicePixelRatio: ResizeObserver ei laukea, jos kankaan CSS-koko pysyy samana mutta tarkkuus muuttuu
     (selaimen zoom tai Emulation). Pinch-zoomissa mittakaavan paluu 1:een laskee kankaat uudelleen. */
  var zoomT = 0;
  function zoomista() {
    zoomT = 0;
    if (window.visualViewport && Math.abs(window.visualViewport.scale - 1) > 0.02) return;
    sadeUudelleen();
  }
  function zoomReq() { clearTimeout(zoomT); zoomT = setTimeout(zoomista, 120); }
  window.addEventListener('resize', zoomReq);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', zoomReq);
  /* v7c: IntersectionObserver on nyt jokaisella Sade-oliolla omansa (konstruktorissa). */
  document.addEventListener('visibilitychange', kaikki);
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', kaikki); else if (mq.addListener) mq.addListener(kaikki); }
  kaikki();
})();
