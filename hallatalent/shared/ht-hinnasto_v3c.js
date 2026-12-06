/* HallaTalent hinnasto ja julkaisulaskuri v3c. TAULUKKO ja laske ovat puhtaita funktioita, joita selain ja Node-testi käyttävät samana tiedostona.
   Kieli luetaan html-elementin lang-attribuutista (fi tai en). Hinnat ovat senteinä (alv 0 %). Numerorullan ja liukusäätimen koodi on kopio
   tiedostosta hallalink/shared/hl-laskuri_v3i.js (rivit 217-397), muuttamatta. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HTHinnasto = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Paketit, hinnat ja rajat yhdessä paikassa. hinta: kuukausihinta sentteinä. julkaisuhinta: lisä per julkaisu sentteinä (vain Käytön mukaan).
     raja: paketin sisältämä julkaisumäärä, jota suuremmalle määrälle pakettia ei voi valita (lisäjulkaisun hintaa ei ole päätetty).
     valinta: määrä, jonka kortin klikkaus asettaa liukusäätimeen. ylaraja: tätä suuremmalle määrälle ei näytetä hintaa. */
  var TAULUKKO = {
    ylaraja: 100, liukuMax: 150, oletus: 10,
    paketit: [
      { avain: 'kaytto', nimi: 'Käytön mukaan', nimiEn: 'Pay as you go', hinta: 990, julkaisuhinta: 1490, raja: null, valinta: 1 },
      { avain: 'p10', nimi: '10 julkaisua', nimiEn: '10 publications', hinta: 9900, julkaisuhinta: null, raja: 10, valinta: 10 },
      { avain: 'p40', nimi: '40 julkaisua', nimiEn: '40 publications', hinta: 24900, julkaisuhinta: null, raja: 40, valinta: 40 },
      { avain: 'p100', nimi: '100 julkaisua', nimiEn: '100 publications', hinta: 50000, julkaisuhinta: null, raja: 100, valinta: 100 }
    ]
  };

  /* Paketin kuukausihinta n julkaisulle, tai null, jos paketti ei kata n julkaisua. */
  function hintaPaketille(p, n) {
    if (p.julkaisuhinta !== null && p.julkaisuhinta !== undefined) return p.hinta + n * p.julkaisuhinta;
    return n <= p.raja ? p.hinta : null;
  }
  /* Halvin voittaa, tasatilanteessa valitaan isompi paketti (<=, koska järjestys on pienin ensin). Yli ylärajan ei hintaa. */
  function laske(n, paketit, ylaraja) {
    var paras = null, i, h;
    if (n > ylaraja) return { yli: true, indeksi: -1, paketti: null, hinta: null, julkaisuja: n };
    for (i = 0; i < paketit.length; i++) {
      h = hintaPaketille(paketit[i], n);
      if (h === null) continue;
      if (paras === null || h <= paras.hinta) paras = { yli: false, indeksi: i, paketti: paketit[i], hinta: h, julkaisuja: n };
    }
    return paras;
  }

  function senteina(c) {
    var e = Math.floor(c / 100), s = c % 100;
    return String(e).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (s ? ',' + (s < 10 ? '0' : '') + s : '');
  }
  /* Euromuoto: desimaalipilkku ja U+00A0 tuhaterottimena ja ennen euromerkkiä, esim. 9,90 €. */
  function euroSnt(c) { return senteina(c) + '\u00a0€'; }
  function puheEuro(c) { return senteina(c).replace('\u00a0', ' '); }

  function lkm(n, yks, mon) { return n + ' ' + (n === 1 ? yks : mon); }
  var KIELI = {
    fi: {
      julkaisua: function (n) { return lkm(n, 'julkaisu', 'julkaisua'); },
      ei: 'Ei lisäjulkaisuja', perusmaksu: 'Perusmaksu ', kaytossa: function (n, raja) { return raja === null || raja === undefined ? 'Käytössä ' + n + ' julkaisua' : 'Käytössä ' + n + '/' + raja + ' julkaisua'; },
      eiKata: 'Ei kata valintaa', kattaaEnint: function (n) { return 'Kattaa enintään ' + n; },
      otaYhteytta: 'Ota yhteyttä', eiLaskettu: 'Hintaa ei lasketa', yhteensa: function (s) { return 'Yhteensä ' + s + '/kk'; },
      lisanaOtsikko: 'Lisänä valintasi mukaan', suositeltu: 'Suositeltu paketti. ',
      eiSisaltyvia: 'Ei kuukausikiintiötä', kk: ' / kk, alv 0 %', julkaisuKohti: ' / julkaisu', kiintea: 'Kiinteä kuukausihinta',
      eiSiirry: 'Käyttämättömät julkaisut eivät siirry', kuukaudessa: function (n) { return n + ' julkaisua kuukaudessa'; },
      julkaisujaKk: 'Julkaisuja kuukaudessa: ', enimmaismaara: function (n) { return 'Pakettien enimmäismäärä on ' + n; },
      jaaKayttamatta: function (n) { return 'Käyttämättä jää ' + lkm(n, 'julkaisu', 'julkaisua'); },
      eyebrow: 'Edullisin vaihtoehto', eyebrowYli: function (n) { return 'Yli ' + n + ' julkaisua'; },
      tarjousOtsikko: 'HallaTalent tarjouspyyntö',
      kuulutus: function (nimi, c) { return 'Edullisin vaihtoehto: ' + nimi + ', ' + puheEuro(c) + ' euroa kuukaudessa, alv 0 %.'; },
      kuulutusYli: function (n) { return 'Yli ' + n + ' julkaisua: ota yhteyttä.'; }
    },
    en: {
      julkaisua: function (n) { return lkm(n, 'publication', 'publications'); },
      ei: 'No extra publications', perusmaksu: 'Base fee ', kaytossa: function (n, raja) { return raja === null || raja === undefined ? 'Using ' + n + ' publications' : 'Using ' + n + '/' + raja + ' publications'; },
      eiKata: 'Does not cover it', kattaaEnint: function (n) { return 'Covers up to ' + n; },
      otaYhteytta: 'Contact us', eiLaskettu: 'No price calculated', yhteensa: function (s) { return 'Total ' + s + '/month'; },
      lisanaOtsikko: 'Added to your selection', suositeltu: 'Recommended plan. ',
      eiSisaltyvia: 'No monthly quota', kk: ' / month, excl. VAT', julkaisuKohti: ' / publication', kiintea: 'Fixed monthly price',
      eiSiirry: 'Unused publications do not carry over', kuukaudessa: function (n) { return n + ' publications per month'; },
      julkaisujaKk: 'Publications per month: ', enimmaismaara: function (n) { return 'The largest package is ' + n; },
      jaaKayttamatta: function (n) { return lkm(n, 'publication', 'publications') + ' left unused'; },
      eyebrow: 'Lowest price option', eyebrowYli: function (n) { return 'Over ' + n + ' publications'; },
      tarjousOtsikko: 'HallaTalent quote request',
      kuulutus: function (nimi, c) { return 'Lowest price option: ' + nimi + ', ' + puheEuro(c) + ' euros per month, excl. VAT.'; },
      kuulutusYli: function (n) { return 'Over ' + n + ' publications: contact us.'; }
    }
  };
  function kieliOlio(k) { return KIELI[k] || KIELI.fi; }
  function pNimi(p, k) { return k === 'en' && p.nimiEn ? p.nimiEn : p.nimi; }

  /* Hinnastokortin aina näkyvä luettelo: kolme riviä kaikissa korteissa. Luvut vain TAULUKOSTA. */
  function korttiRivit(p, k) {
    var K = kieliOlio(k), kaytto = p.julkaisuhinta !== null && p.julkaisuhinta !== undefined;
    return [
      { luokka: 'pc-paikat-a', teksti: kaytto ? K.eiSisaltyvia : K.kuukaudessa(p.raja) },
      { luokka: 'pc-paikat-w', teksti: kaytto ? euroSnt(p.julkaisuhinta) + K.julkaisuKohti : K.kiintea },
      { luokka: 'pc-raja', teksti: kaytto ? '' : K.eiSiirry }
    ];
  }
  /* Lisäosio: aina kolme riviä kaikissa korteissa. Käytön mukaan: lisäjulkaisut, perusmaksu ja summa. Paketit: ei lisäjulkaisuja (lisäjulkaisun hintaa ei ole),
     valitun määrän ja summan tai rajan. Yli ylärajan kaikissa korteissa Ota yhteyttä ilman hintaa. */
  function lisanaRivit(p, n, k, ylaraja) {
    var K = kieliOlio(k), rivit = [], kaytto = p.julkaisuhinta !== null && p.julkaisuhinta !== undefined, summa = 0, kelpaa;
    if (n > ylaraja) {
      rivit = [K.otaYhteytta, K.kaytossa(n, p.raja), K.eiLaskettu];
    } else if (kaytto) {
      summa = p.hinta + n * p.julkaisuhinta;
      rivit.push(n > 0 ? { etu: '+' + K.julkaisua(n) + ' ', sulut: '(' + n + ' \u00d7 ' + euroSnt(p.julkaisuhinta) + ')' } : K.ei);
      rivit.push(K.perusmaksu + euroSnt(p.hinta));
      rivit.push(K.yhteensa(euroSnt(summa)));
    } else {
      kelpaa = n <= p.raja; summa = kelpaa ? p.hinta : 0;
      rivit.push(kelpaa ? K.ei : K.eiKata);
      rivit.push(K.kaytossa(n, p.raja));
      rivit.push(kelpaa ? K.yhteensa(euroSnt(p.hinta)) : K.kattaaEnint(p.raja));
    }
    return { otsikko: K.lisanaOtsikko, rivit: rivit, yhteensa: summa, nayta: true };
  }
  function lisanaRiviTeksti(r) {
    if (!r) return '';
    if (typeof r === 'string') return r;
    return (r.etu || '') + (r.sulut || '');
  }
  /* Tuloskortin luettelorivit: kolme paikkaa, jotta korkeus ei vaihtele. */
  function tulosRivit(t, k, ylaraja) {
    var K = kieliOlio(k), n = t.julkaisuja, rivit = ['', '', ''], p = t.paketti;
    rivit[0] = K.julkaisujaKk + n;
    if (t.yli) { rivit[1] = K.enimmaismaara(ylaraja); return rivit; }
    if (p.julkaisuhinta !== null && p.julkaisuhinta !== undefined) {
      rivit[1] = K.perusmaksu + euroSnt(p.hinta) + (n > 0 ? ' + ' + n + ' \u00d7 ' + euroSnt(p.julkaisuhinta) : '');
      rivit[2] = K.eiSisaltyvia;
    } else {
      rivit[1] = K.kiintea;
      rivit[2] = K.jaaKayttamatta(p.raja - n);
    }
    return rivit;
  }

  /* Testikäyttöön: vertaa HTML:n hinnastokortit taulukkoon. Palauttaa löytyneet erot (tyhjä lista = kortit vastaavat taulukkoa). */
  function vertaaKortit(doc, taulukko, k) {
    var K = kieliOlio(k), erot = [], kortit = doc.querySelectorAll('#hinnasto .ptgrid .tc'), i, p, kt;
    if (kortit.length !== taulukko.paketit.length) erot.push('Kortteja ' + kortit.length + ', taulukossa ' + taulukko.paketit.length);
    for (i = 0; i < kortit.length; i++) {
      kt = kortit[i]; p = taulukko.paketit[i];
      var nimi = (kt.querySelector('.live h3') || {}).textContent, amt = (kt.querySelector('.live .amt') || {}).textContent || '';
      if (!p || pNimi(p, k) !== nimi) { erot.push('Järjestys tai nimi, kortti ' + i + ': ' + nimi); continue; }
      if (kt.getAttribute('data-avain') !== p.avain) erot.push(nimi + ': data-avain ' + kt.getAttribute('data-avain'));
      var odotettu = euroSnt(p.hinta) + ' ' + (k === 'en' ? '/ month' : '/ kk');
      if (amt.replace(/\s+/g, ' ').trim() !== odotettu.replace(/\u00a0/g, '\u00a0')) erot.push(nimi + ': hinta "' + amt.trim() + '" vs "' + odotettu + '"');
      korttiRivit(p, k).forEach(function (r) {
        var li = kt.querySelector('.live .pc-lista .' + r.luokka);
        if (!li) erot.push(nimi + ': rivi ' + r.luokka + ' puuttuu');
        else if (li.textContent !== r.teksti) erot.push(nimi + ': ' + r.luokka + ' "' + li.textContent + '" vs "' + r.teksti + '"');
      });
    }
    return erot;
  }

  /* ---------- v2: liukusäätimien visuaali, jousi, aalto ja rullaava hinta ----------
     Natiivi input type=range on päällimmäisenä ja hoitaa näppäimistön, kosketuksen, ruudunlukijan ja focusin.
     Visuaali (raide, canvas-täyttö ja kahva) on sen alla, pointer-events:none.
     Animaatiossa muutetaan vain transformia, opacitya ja canvasin piirtoa. Yksi requestAnimationFrame-silmukka,
     joka pysähtyy, kun kaikki on asettunut. v3: tekstit kirjoitetaan heti arvon muuttuessa varattuihin, kiinteän kokoisiin laatikoihin. */
  var FYSIIKKA = { rullaHinta: 420, rullaArvo: 200 };      /* ms; liukusäätimen fysiikka on HL-LIUKU-lohkossa */

  function helppo(t) { return 1 - Math.pow(1 - t, 3); }
  function rajaa(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* Tween ruutuajalla: t0 asetetaan seuraavassa ruudussa, joten kello on aina requestAnimationFrame-aika. */
  function Tween(arvo, kesto) { this.arvo = arvo; this.alku = arvo; this.loppu = arvo; this.t0 = null; this.kesto = kesto; this.kesken = false; }
  Tween.prototype.kohde = function (x, heti) { if (heti) { this.arvo = this.alku = this.loppu = x; this.kesken = false; return; } if (x === this.loppu) return; this.alku = this.arvo; this.loppu = x; this.t0 = null; this.kesken = true; };
  Tween.prototype.askel = function (ts) {
    if (!this.kesken) return false;
    if (this.t0 === null) this.t0 = ts;
    var p = rajaa((ts - this.t0) / this.kesto, 0, 1);
    this.arvo = this.alku + (this.loppu - this.alku) * helppo(p);
    if (p >= 1) { this.arvo = this.loppu; this.kesken = false; }
    return true;
  };

  /* Rullaava luku: jokainen numeropaikka on oma pystysarake, jota siirretään translateY:llä. */
  /* siirra: 0 = ei siirtoa (oikealle tasattu), 1 = vasemmalle tasattu, 0.5 = keskitetty. erotin: tuhaterotin ensimmäisen paikan jälkeen. */
  function Rulla(el, paikkoja, jalki, siirra, erotin) {
    var doc = el.ownerDocument, i, j, html = '<span class="od-ryhma">';
    for (i = 0; i < paikkoja; i++) {
      if (erotin && i === 1) html += '<span class="od-erotin">\u00a0</span>';
      html += '<span class="od-p"><span class="od-m">0</span><span class="od-s">';
      for (j = 0; j < 10; j++) html += '<span>' + j + '</span>';
      html += '</span></span>';
    }
    html += (jalki || '') + '</span>';
    el.innerHTML = html;
    this.ryhma = el.querySelector('.od-ryhma');
    this.sarakkeet = [].slice.call(el.querySelectorAll('.od-s'));
    this.paikat = [].slice.call(el.querySelectorAll('.od-p'));
    this.erotin = el.querySelector('.od-erotin'); this.erotinLeveys = 0;
    this.n = paikkoja; this.siirra = siirra || 0; this.leveys = 0; this.kesto = 0;
    this.pos = []; this.nak = [];
    var self = this;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { self.mittaa(); self.kirjoita(); }).observe(this.paikat[0]);
    this.mittaa();
  }
  Rulla.prototype.mittaa = function () { this.leveys = this.paikat[0].offsetWidth; this.erotinLeveys = this.erotin ? this.erotin.offsetWidth : 0; };
  Rulla.prototype.alusta = function (n, kesto) {
    this.kesto = kesto;
    for (var i = 0; i < this.n; i++) { this.pos.push(new Tween(0, kesto)); this.nak.push(new Tween(1, kesto)); }
    this.aseta(n, true);
  };
  Rulla.prototype.aseta = function (n, heti) {
    var s = String(Math.max(0, Math.round(n))), i, merkki;
    while (s.length < this.n) s = ' ' + s;
    for (i = 0; i < this.n; i++) {
      merkki = s.charAt(s.length - this.n + i);
      if (merkki === ' ') { this.nak[i].kohde(0, heti); }
      else { this.nak[i].kohde(1, heti); this.pos[i].kohde(+merkki, heti); }
    }
    if (heti) this.kirjoita();
  };
  Rulla.prototype.askel = function (ts) {
    var liikkuu = false, i;
    for (i = 0; i < this.n; i++) { if (this.pos[i].askel(ts)) liikkuu = true; if (this.nak[i].askel(ts)) liikkuu = true; }
    if (liikkuu) this.kirjoita();
    return liikkuu;
  };
  Rulla.prototype.kirjoita = function () {
    for (var i = 0; i < this.n; i++) {
      this.sarakkeet[i].style.transform = 'translate3d(0,' + (-this.pos[i].arvo * 10) + '%,0)';
      this.paikat[i].style.opacity = this.nak[i].arvo;
    }
    if (this.erotin) this.erotin.style.opacity = this.nak[0].arvo;
    if (this.siirra) {
      var piilo = 0;
      for (i = 0; i < this.n - 1; i++) piilo += (1 - this.nak[i].arvo) * this.leveys;
      if (this.erotin) piilo += (1 - this.nak[0].arvo) * this.erotinLeveys;
      this.ryhma.style.transform = 'translate3d(' + (-piilo * this.siirra) + 'px,0,0)';
    }
  };

  /* HL-LIUKU v3 alkaa. Itsenäinen lohko: liukusäätimen visuaali, kopioitavissa sellaisenaan (tarvitsee vain HL-LIUKU-tyylilohkon ja merkinnän
     .pc-liuku > .pc-raide + canvas.pc-taytto + .pc-kahva + input[type=range]). Käyttö: var l = new Liuku(input); l.kohde(); l.askel(dt) ruudussa.
     Kaksi jousta (kahva ja täyttö), canvas-täyttö aaltoilevalla etureunalla.
     v3-sääntö: täytön näkyvä oikea reuna ei koskaan ylitä kahvan näkyvää keskikohtaa. Täyttö seuraa jousella perässä,
     ja sen reuna leikataan arvoon min(täyttö, kahvan keskikohta - 1 px - etureunan kaari ja aalto). Aalto jää kahvan alle tai taakse. */
  var LIUKU = {
    kahva: { jaykkyys: 1600, vaimennus: 80, massa: 1 },   /* kriittisesti vaimennettu: seuraa sormea ilman heilahdusta */
    taytto: { jaykkyys: 180, vaimennus: 15, massa: 1 },   /* vaimennussuhde 0,56: täyttö jää jousella perään, reuna rajataan kahvaan */
    aaltoMaksimi: 4, aaltoNopeus: 16, venytysMaksimi: 0.18, KAHVA: 28, PALKKI: 12
  };
  function liukuRajaa(x, a, b) { return x < a ? a : x > b ? b : x; }
  /* Liukuväri sivun brändimuuttujasta --frost (tumma, keski, vaalea ja keskikohdan paikka). Suunta CSS-muuttujasta --pc-liuku-suunta:
     tumma-vaalea (oletus, sama suunta kuin --frost) tai vaalea-tumma. Liukuväri on ankkuroitu koko raidan leveydelle, ei täytön pituuteen. */
  function liukuVarit(el, varalla) {
    var cs = getComputedStyle(el), f = cs.getPropertyValue('--frost') || '', m = f.match(/#[0-9a-fA-F]{6}/g), p = f.match(/(\d+(?:\.\d+)?)%/g);
    var v = m && m.length >= 3 ? [m[0], m[1], m[m.length - 1]] : (varalla || ['#0B2A5B', '#154A8A', '#2E6FB5']);
    var keski = p && p.length >= 2 ? parseFloat(p[1]) / 100 : 0.55;
    if ((cs.getPropertyValue('--pc-liuku-suunta') || '').trim() === 'vaalea-tumma') { v = [v[2], v[1], v[0]]; keski = 1 - keski; }
    return { varit: v, keski: keski };
  }
  function Liuku(input, varit) {
    var doc = input.ownerDocument;
    this.input = input; this.kaari = input.parentNode;
    this.canvas = this.kaari.querySelector('canvas'); this.kahva = this.kaari.querySelector('.pc-kahva');
    this.ctx = this.canvas.getContext('2d'); this.varit = varit;
    this.W = 0; this.H = 44; this.dpr = 1;
    this.kx = 0; this.kv = 0; this.tx = 0; this.tv = 0; this.kohdeX = 0; this.vaihe = 0; this.aalto = 0;
    var self = this;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { self.mitoita(); }).observe(this.kaari);
    this.mitoita();
  }
  Liuku.prototype.osuus = function () { var min = +this.input.min, max = +this.input.max; return (+this.input.value - min) / (max - min); };
  Liuku.prototype.mitoita = function () {
    var r = this.kaari.getBoundingClientRect();
    if (!r.width) return;
    this.W = r.width; this.H = r.height || 44;
    this.dpr = Math.min((typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) || 1, 2);
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    this.gradientti = this.ctx.createLinearGradient(0, 0, this.W, 0);
    var lv = liukuVarit(this.kaari, this.varit); this.liukuvari = lv;
    this.gradientti.addColorStop(0, lv.varit[0]); this.gradientti.addColorStop(lv.keski, lv.varit[1]); this.gradientti.addColorStop(1, lv.varit[2]);
    this.kohde(true);
  };
  Liuku.prototype.kohde = function (heti) {
    this.kohdeX = LIUKU.KAHVA / 2 + this.osuus() * (this.W - LIUKU.KAHVA);
    if (heti) { this.kx = this.tx = this.kohdeX; this.kv = this.tv = 0; this.aalto = 0; this.piirra(); }
  };
  Liuku.prototype.askel = function (dt) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, i, a, K = LIUKU.kahva, T = LIUKU.taytto;
    for (i = 0; i < n; i++) {
      a = (-K.jaykkyys * (this.kx - this.kohdeX) - K.vaimennus * this.kv) / K.massa; this.kv += a * h; this.kx += this.kv * h;
      a = (-T.jaykkyys * (this.tx - this.kohdeX) - T.vaimennus * this.tv) / T.massa; this.tv += a * h; this.tx += this.tv * h;
    }
    this.vaihe += dt * LIUKU.aaltoNopeus;
    this.aalto = LIUKU.aaltoMaksimi * Math.tanh(Math.abs(this.tv) / 500);
    var lepo = Math.abs(this.kx - this.kohdeX) < 0.05 && Math.abs(this.kv) < 2 && Math.abs(this.tx - this.kohdeX) < 0.05 && Math.abs(this.tv) < 2;
    if (lepo) { this.kx = this.tx = this.kohdeX; this.kv = this.tv = 0; this.aalto = 0; }
    this.piirra();
    return !lepo;
  };
  Liuku.prototype.piirra = function () {
    var c = this.ctx, W = this.W, H = this.H, cy = H / 2, hh = LIUKU.PALKKI / 2, d = this.dpr;
    if (!W) return;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    /* kahva: venyy liikkeen suuntaan, rajattu. Lasketaan ensin, koska täytön reuna rajataan kahvan näkyvään keskikohtaan. */
    var v = this.kv, sx = 1 + LIUKU.venytysMaksimi * Math.tanh(Math.abs(v) / 1200), sy = 1 - 0.5 * (sx - 1);
    var siirto = (v > 0 ? 1 : v < 0 ? -1 : 0) * (sx - 1) * LIUKU.KAHVA / 4, keski = this.kx + siirto;
    var A = this.aalto, ph = this.vaihe, alue = 30, paisu = 0.35 * A, i, x, s, y, pisteet = 12;
    /* etureunan oikeanpuoleisin kohta on xe + hh + paisu + A, joten xe rajataan niin, että se jää 1 px kahvan keskikohdan taakse.
       Raidan alussa aaltoa ja paisuntaa pienennetään, jos ne eivät mahdu; jos pieninkään kaari ei mahdu, täyttöä ei piirretä (se on kahvan alla). */
    var raja = keski - 1, tila = raja - 2 * hh, ulko = paisu + A;
    this.keski = keski;
    this.kahva.style.transform = 'translate3d(' + (this.kx - LIUKU.KAHVA / 2 + siirto) + 'px,0,0) scale(' + sx + ',' + sy + ')';
    if (tila < 0) { this.reuna = 0; return; }
    if (ulko > tila) { A *= tila / ulko; paisu *= tila / ulko; }
    var xe = liukuRajaa(Math.min(this.tx, raja - hh - paisu - A), hh, W - hh);
    this.reuna = xe + hh + paisu + A;
    c.beginPath();
    c.moveTo(hh, cy - hh);
    /* yläreuna: tasainen, etureunan lähellä kevyt väre ja paisunta */
    for (i = 0; i <= pisteet; i++) {
      x = Math.max(hh, xe - alue + alue * i / pisteet); s = (x - (xe - alue)) / alue; s = s < 0 ? 0 : s * s * (3 - 2 * s);
      y = cy - hh - s * (paisu + 0.5 * A * Math.sin(ph * 1.3 + x / 5));
      c.lineTo(x, y);
    }
    /* etureuna: puoliympyrä, jonka reuna aaltoilee */
    for (i = 0; i <= 16; i++) {
      var th = -Math.PI / 2 + Math.PI * i / 16, cs = Math.cos(th);
      c.lineTo(xe + (hh + paisu) * cs + A * Math.sin(ph + 2.5 * th) * cs, cy + (hh + paisu) * Math.sin(th));
    }
    for (i = pisteet; i >= 0; i--) {
      x = Math.max(hh, xe - alue + alue * i / pisteet); s = (x - (xe - alue)) / alue; s = s < 0 ? 0 : s * s * (3 - 2 * s);
      y = cy + hh + s * (paisu + 0.5 * A * Math.sin(ph * 1.1 + x / 5 + 1.7));
      c.lineTo(x, y);
    }
    c.lineTo(hh, cy + hh);
    c.arc(hh, cy, hh, Math.PI / 2, Math.PI * 1.5);
    c.closePath();
    c.fillStyle = this.gradientti; c.fill();
  };
  /* HL-LIUKU v3 loppuu */

  function alusta(doc, taulukko) {
    taulukko = taulukko || TAULUKKO;
    var k = (doc.documentElement.getAttribute('lang') || 'fi').slice(0, 2) === 'en' ? 'en' : 'fi', K = kieliOlio(k);
    var juuri = doc.getElementById('laskuri');
    if (!juuri) return null;
    var ylaraja = taulukko.ylaraja;
    var paketit = taulukko.paketit.map(function (p) { var o = {}; for (var a in p) o[a] = p[a]; return o; });
    paketit.forEach(function (p) { p.elementti = doc.querySelector('#hinnasto .ptgrid .tc[data-avain="' + p.avain + '"]'); });
    var sj = doc.getElementById('pc-julkaisut');
    var eNimi = doc.getElementById('pc-nimi'), eHintaTeksti = doc.getElementById('pc-hinta-teksti'), eEyebrow = doc.getElementById('pc-eyebrow');
    var eRiviA = doc.getElementById('pc-rivi-a'), eRiviW = doc.getElementById('pc-rivi-w'), eKo = doc.getElementById('pc-kayttoonotto'), eNappi = doc.getElementById('pc-tarjous');
    var live = doc.getElementById('pc-live'), tulos = doc.getElementById('pc-tulos'), eRulla = doc.getElementById('pc-hinta-rulla');
    /* Yhteysosoite sivun omasta mailto-linkistä (Pyydä esittely tai Request a demo), ei kirjoitettu tähän. Sivulla ei ole lomaketta. */
    var osoite = '', linkit = doc.querySelectorAll('a[href^="mailto:"]'), li;
    for (li = 0; li < linkit.length && !osoite; li++) if (!juuri.contains(linkit[li]) && !doc.getElementById('hinnasto').contains(linkit[li])) osoite = linkit[li].getAttribute('href').slice(7).split('?')[0];
    if (!osoite) osoite = 'info@hallabit.fi';
    var ajastin = null, viimeViesti = '', viimeisin = null, odottava = null;
    paketit.forEach(function (p) {
      if (!p.elementti) return;
      var s = doc.createElement('span'); s.className = 'pc-vh'; s.setAttribute('data-suositus-teksti', '');
      p.elementti.querySelector('.live .in').insertBefore(s, p.elementti.querySelector('.live .in').firstChild);
      p.merkki = s;
      p.lisana = p.elementti.querySelectorAll('.pc-lisana');
      korttiRivit(p, k).forEach(function (r) {
        p.elementti.querySelectorAll('.pc-lista .' + r.luokka).forEach(function (li) {
          li.textContent = r.teksti;
          if (r.teksti) li.removeAttribute('aria-hidden');
          else li.setAttribute('aria-hidden', 'true');
        });
      });
    });

    /* Varavärit, jos --frost puuttuu. Täyttö käyttää --frost-liukuväriä (määritelty .ht-hinnasto-osiolla). */
    var varit = ['#0B2A5B', '#154A8A', '#2E6FB5'];
    var rm = (typeof matchMedia === 'function') ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

    var liukuJ = new Liuku(sj, varit);
    var rullaJ = new Rulla(doc.getElementById('pc-julkaisut-arvo'), 3, '', false);
    var rullaH = new Rulla(eRulla, 3, '<span class="od-des"></span><span class="od-eur">\u00a0€</span>', 0.5, false);
    var eDes = eRulla.querySelector('.od-des');
    var korostettu = null, pulssi = 0, kayttajaKayttiLaskuria = false, ohjelmallinenAsetus = false;
    var kaynnissa = false, edellinen = null, tila = { ruutuja: 0, asettui: 0, kaynnistyksia: 0, kaynnissa: false };

    /* Tarjouspyynnön viesti: määrä, paketti ja hinta. Yli ylärajan ei hintaa. */
    function viesti_(t) {
      var osat = [K.julkaisujaKk + t.julkaisuja];
      if (t.yli) osat.push(K.eyebrowYli(ylaraja));
      else {
        osat.push((k === 'en' ? 'Suggested plan: ' : 'Ehdotettu paketti: ') + pNimi(t.paketti, k));
        osat.push((k === 'en' ? 'Monthly price: ' : 'Kuukausihinta: ') + euroSnt(t.hinta) + (k === 'en' ? ' (excl. VAT)' : ' (alv 0 %)'));
      }
      return 'mailto:' + osoite + '?subject=' + encodeURIComponent(K.tarjousOtsikko) + '&body=' + encodeURIComponent(osat.join('\r\n'));
    }
    /* Korttien korostus heti arvon muuttuessa: vain luokan vaihto. Yli ylärajan mikään kortti ei ole valittu. */
    function korosta(t) {
      paketit.forEach(function (p) {
        if (!p.elementti) return;
        var oma = !t.yli && p === t.paketti;
        if (oma) p.elementti.classList.add('suositus');
        else p.elementti.classList.remove('suositus');
        if (kayttajaKayttiLaskuria && oma) p.elementti.classList.add('pc-laskuri-suositus');
        else p.elementti.classList.remove('pc-laskuri-suositus');
        p.elementti.setAttribute('aria-pressed', oma ? 'true' : 'false');
      });
      korostettu = t.yli ? null : t.paketti;
    }
    /* Määrä TAULUKKO-tietueen valinta-kentästä (lähde: paketit, sama olio kuin laske()). */
    function asetaSaatimet(p) {
      if (p.valinta === null || p.valinta === undefined) return;
      ohjelmallinenAsetus = true;
      sj.value = String(p.valinta);
      sj.dispatchEvent(new Event('input', { bubbles: true }));
      ohjelmallinenAsetus = false;
    }
    function vieritaLaskuriin() {
      if (typeof matchMedia !== 'function' || !matchMedia('(max-width:759px)').matches) return;
      var otsikko = doc.getElementById('pc-otsikko') || juuri;
      if (!otsikko) return;
      var hdr = doc.querySelector('header.top, header, nav.topnav');
      var hh = hdr ? hdr.getBoundingClientRect().height : 0;
      var r = otsikko.getBoundingClientRect();
      if (r.top >= hh + 8 && r.bottom <= (window.innerHeight || 0)) return;
      var eiLiiketta = (typeof matchMedia === 'function') && matchMedia('(prefers-reduced-motion: reduce)').matches;
      var y = (window.pageYOffset || 0) + r.top - hh - 12;
      if (y < 0) y = 0;
      window.scrollTo({ top: y, behavior: eiLiiketta ? 'auto' : 'smooth' });
    }
    function valitsePaketti(p) { asetaSaatimet(p); vieritaLaskuriin(); }
    function paivitaKorttiNappi(t) {
      var href = viesti_(t);
      paketit.forEach(function (p) {
        if (!p.elementti) return;
        var a = p.elementti.querySelector('.live .pc-kortti-tarjous a');
        if (!a) return;
        var oma = !t.yli && p === t.paketti;
        a.setAttribute('href', href);
        a.setAttribute('tabindex', oma ? '0' : '-1');
        a.setAttribute('aria-hidden', oma ? 'false' : 'true');
      });
    }
    /* Tekstit kirjoitetaan heti arvon muuttuessa. Kirjoitus vain, jos teksti muuttuu. Tekstilaatikoiden koko on varattu CSS:ssä
       (contain: size layout), joten muutos ei muuta laatikon, korttien eikä sivun korkeutta. */
    function aseta_(el, s) { if (el.textContent !== s) el.textContent = s; }
    function taytaLisana(el, d) {
      while (el.firstChild) el.removeChild(el.firstChild);
      if (!d) d = { otsikko: '', rivit: [], nayta: true };
      el.hidden = false;
      el.removeAttribute('aria-hidden');
      var ots = doc.createElement('p');
      ots.className = 'pc-lisana-otsikko';
      ots.textContent = d.otsikko;
      var ul = doc.createElement('ul');
      ul.className = 'pc-lisana-lista';
      d.rivit.forEach(function (r) {
        var li = doc.createElement('li'), etu, sulut;
        if (typeof r === 'string') { li.textContent = r; }
        else {
          if (r.etu) { etu = doc.createTextNode(r.etu); li.appendChild(etu); }
          if (r.sulut) {
            sulut = doc.createElement('span');
            sulut.className = 'pc-lisana-suluissa';
            sulut.textContent = r.sulut;
            li.appendChild(sulut);
          }
        }
        ul.appendChild(li);
      });
      el.appendChild(ots);
      el.appendChild(ul);
    }
    function kirjoitaTekstit(t) {
      var n = t.julkaisuja;
      paketit.forEach(function (p) {
        if (!p.elementti) return;
        var oma = !t.yli && p === t.paketti;
        var d = lisanaRivit(p, n, k, ylaraja);
        aseta_(p.merkki, (kayttajaKayttiLaskuria && oma) ? K.suositeltu : '');
        if (p.lisana) p.lisana.forEach(function (el) { taytaLisana(el, d); });
      });
      var dt = t.yli ? 'yli' : t.paketti.julkaisuhinta !== null ? 'kaytto' : 'paketti';
      if (tulos.getAttribute('data-tila') !== dt) tulos.setAttribute('data-tila', dt);
      aseta_(eEyebrow, t.yli ? K.eyebrowYli(ylaraja) : K.eyebrow);
      aseta_(eNimi, t.yli ? K.otaYhteytta : pNimi(t.paketti, k));
      aseta_(eHintaTeksti, t.yli ? '' : euroSnt(t.hinta) + K.kk);
      aseta_(eDes, (!t.yli && t.hinta % 100) ? ',' + (t.hinta % 100 < 10 ? '0' : '') + (t.hinta % 100) : '');
      var rivit = tulosRivit(t, k, ylaraja);
      aseta_(eRiviA, rivit[0]);
      aseta_(eRiviW, rivit[1]);
      aseta_(eKo, rivit[2]);
      if (eRiviA) eRiviA.setAttribute('aria-hidden', rivit[0] ? 'false' : 'true');
      if (eRiviW) eRiviW.setAttribute('aria-hidden', rivit[1] ? 'false' : 'true');
      eNappi.setAttribute('href', viesti_(t));
      paivitaKorttiNappi(t);
    }
    /* laatikon korostus asettumisen jälkeen: kaksi samanlaista animaatiota vuorotellen, jotta se käynnistyy uudelleen ilman asettelulaskentaa */
    function pulssita() {
      pulssi = 1 - pulssi;
      tulos.classList.remove(pulssi ? 'pc-pulssi-b' : 'pc-pulssi-a'); tulos.classList.add(pulssi ? 'pc-pulssi-a' : 'pc-pulssi-b');
    }
    function ruutu(ts) {
      var dt = edellinen === null ? 1 / 60 : rajaa((ts - edellinen) / 1000, 0, 1 / 30);
      edellinen = ts; tila.ruutuja++;
      var a = liukuJ.askel(dt), c = rullaJ.askel(ts), e = rullaH.askel(ts);
      if (a || c || e) { requestAnimationFrame(ruutu); return; }
      kaynnissa = false; tila.kaynnissa = false; tila.asettui = ts;
      pulssita();
      /* ilmoitus samassa ruudussa kuin tekstit, kun liike on pysähtynyt: vain lopullinen arvo, ei erillistä asettelua myöhemmin */
      if (odottava !== null) { clearTimeout(ajastin); ilmoita(); }
    }
    function ilmoita() { if (odottava !== null && odottava !== viimeViesti) { live.textContent = odottava; viimeViesti = odottava; } odottava = null; }
    function kaynnista() {
      if (kaynnissa) return;
      kaynnissa = true; tila.kaynnissa = true; tila.kaynnistyksia++; edellinen = null;
      requestAnimationFrame(ruutu);
    }
    function ohita() {
      liukuJ.kohde(true);
      [rullaJ, rullaH].forEach(function (r) { r.pos.forEach(function (t) { t.kohde(t.loppu, true); }); r.nak.forEach(function (t) { t.kohde(t.loppu, true); }); r.kirjoita(); });
      if (viimeisin) { kirjoitaTekstit(viimeisin); pulssita(); }
    }

    function paivita(kevyt) {
      var n = parseInt(sj.value, 10);
      var t = laske(n, paketit, ylaraja), viesti, heti = kevyt === true || rm.matches;
      viimeisin = t;
      sj.setAttribute('aria-valuetext', K.julkaisua(n));
      liukuJ.kohde(heti);
      rullaJ.aseta(n, heti);
      if (!t.yli) rullaH.aseta(Math.floor(t.hinta / 100), heti);
      korosta(t);
      kirjoitaTekstit(t);
      if (heti) { pulssita(); if (kaynnissa) ohita(); }
      else kaynnista();
      viesti = t.yli ? K.kuulutusYli(ylaraja) : K.kuulutus(pNimi(t.paketti, k), t.hinta);
      /* Ilmoitus vasta, kun säätö on seisahtunut: vain lopullinen arvo */
      if (kevyt !== true) {
        clearTimeout(ajastin);
        odottava = viesti;
        /* varalla, kun liikettä ei ole (vähennetty liike): ilmoitus 700 ms viimeisen muutoksen jälkeen; liikkeen aikana odotetaan asettumista */
        ajastin = setTimeout(function () { if (!kaynnissa) ilmoita(); }, 700);
      }
      return t;
    }

    function sivuaskel(el, suunta) {
      var min = parseInt(el.min, 10), max = parseInt(el.max, 10), v = parseInt(el.value, 10);
      var askel = Math.max(1, Math.round((max - min) / 10));
      el.value = Math.min(max, Math.max(min, v + suunta * askel));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    /* Painike: viesti rakennetaan vielä klikkaushetkellä nykyisestä arvosta */
    eNappi.addEventListener('click', function () { eNappi.setAttribute('href', viesti_(laske(parseInt(sj.value, 10), paketit, ylaraja))); });
    [sj].forEach(function (el) {
      el.addEventListener('input', function () {
        if (ohjelmallinenAsetus) kayttajaKayttiLaskuria = false;
        else kayttajaKayttiLaskuria = true;
        paivita(false);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'PageUp') { e.preventDefault(); sivuaskel(el, 1); }
        else if (e.key === 'PageDown') { e.preventDefault(); sivuaskel(el, -1); }
      });
    });
    paketit.forEach(function (p) {
      if (!p.elementti) return;
      p.elementti.addEventListener('click', function () { valitsePaketti(p); });
      p.elementti.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') valitsePaketti(p);
      });
      var nappi = p.elementti.querySelector('.live .pc-kortti-tarjous a');
      if (nappi) {
        nappi.addEventListener('click', function (e) { e.stopPropagation(); });
        nappi.addEventListener('keydown', function (e) { e.stopPropagation(); });
      }
    });
    rullaJ.alusta(+sj.value, FYSIIKKA.rullaArvo); rullaH.alusta(0, FYSIIKKA.rullaHinta);
    paivita(true);
    juuri.classList.add('pc-v2');
    return { kieli: k, paketit: paketit, paivita: paivita, ohita: ohita, osoite: osoite, viesti: viesti_, liukusaatimet: [liukuJ], tila: function () { return { ruutuja: tila.ruutuja, asettui: tila.asettui, kaynnistyksia: tila.kaynnistyksia, kaynnissa: tila.kaynnissa }; } };
  }

  var api = { KIELI: KIELI, TAULUKKO: TAULUKKO, FYSIIKKA: FYSIIKKA, laske: laske, hintaPaketille: hintaPaketille, euroSnt: euroSnt, vertaaKortit: vertaaKortit, alusta: alusta,
    tulosRivit: tulosRivit, korttiRivit: korttiRivit, lisanaRivit: lisanaRivit, lisanaRiviTeksti: lisanaRiviTeksti, pNimi: pNimi, instanssi: null };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { api.instanssi = alusta(document); });
    else api.instanssi = alusta(document);
  }
  return api;
});
