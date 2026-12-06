/* HallaLink pakettilaskuri v3i. Taulukko ja laskenta (TAULUKKO, laske) ovat puhtaita funktioita, joita selain ja Node-testi käyttävät samana tiedostona.
   Kieli luetaan html-elementin lang-attribuutista (fi tai en). Paketit, hinnat ja lisäpaikkahinnat ovat TAULUKKO-vakiossa alla. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HLLaskuri = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Kaikki paketit, hinnat, paikat, ominaisuudet ja lisäpaikkojen hinnat yhdessä paikassa. Laskuri lukee arvonsa tästä.
     Hinnastokortit ovat HTML:ssä, ja vertaaKortit tarkistaa, että ne vastaavat tätä taulukkoa.
     hinta null: paketti jätetään pois halvimman haussa. lisapaikat false: paketti käy vain, jos tarve mahtuu sen paikkoihin ilman lisäpaikkoja. */
  var TAULUKKO = {
    lisapaikat: { admin: 39, worker: 19 },
    paketit: [
      { avain: 'solo', nimi: 'Solo', nimiEn: 'Solo', hinta: 59, admins: 1, workers: 0, kayttoonotto: 99, lisapaikat: false, adminsMax: 1, ominaisuudet: { tarjouslaskenta: false } },
      { avain: 'start', nimi: 'Start', nimiEn: 'Start', hinta: 79, admins: 1, workers: 2, kayttoonotto: 99, lisapaikat: true, adminsMax: 2, ominaisuudet: { tarjouslaskenta: true } },
      { avain: 'tiimi', nimi: 'Tiimi', nimiEn: 'Team', hinta: 229, admins: 2, workers: 10, kayttoonotto: 290, lisapaikat: true, adminsMax: 4, ominaisuudet: { tarjouslaskenta: true } },
      { avain: 'yritys', nimi: 'Yritys', nimiEn: 'Business', hinta: 499, admins: 3, workers: 25, kayttoonotto: 590, lisapaikat: true, adminsMax: 7, ominaisuudet: { tarjouslaskenta: true } },
      { avain: 'iso_yritys', nimi: 'Iso yritys', nimiEn: 'Large business', hinta: 899, admins: 5, workers: 50, kayttoonotto: 990, lisapaikat: true, ominaisuudet: { tarjouslaskenta: true } }
    ]
  };

  /* paketit: pienimmästä suurimpaan [{avain, nimi, hinta, admins, workers, kayttoonotto}]
     lisa: {admin, worker}. Hinta = paketti + puuttuvat paikat kertaa lisäpaikan hinta.
     Halvin voittaa, tasatilanteessa valitaan isompi paketti (<=, koska järjestys on pienin ensin). */
  function laske(admins, workers, paketit, lisa) {
    var paras = null, i, p, la, lw, hinta, iso = null;
    for (i = 0; i < paketit.length; i++) {
      p = paketit[i];
      if (p.hinta === null || p.hinta === undefined) continue; /* hinta auki: ei mukaan hakuun */
      iso = p;
      if (p.lisapaikat === false && (admins > p.admins || workers > p.workers)) continue; /* lisäpaikkoja ei voi ostaa: vain jos tarve mahtuu pakettiin */
      if (p.adminsMax != null && admins > p.adminsMax) continue; /* hallintokäyttäjien yläraja lisäpaikkoineen */
      la = Math.max(0, admins - p.admins);
      lw = Math.max(0, workers - p.workers);
      hinta = p.hinta + la * lisa.admin + lw * lisa.worker;
      if (paras === null || hinta <= paras.hinta) paras = { indeksi: i, paketti: p, lisaAdmins: la, lisaWorkers: lw, hinta: hinta };
    }
    paras.tarjous = admins > iso.admins || workers > iso.workers;
    paras.tarveAdmins = admins;
    paras.tarveWorkers = workers;
    return paras;
  }

  /* Kielikohtaiset tekstit. Kieli: 'fi' tai 'en' (alusta lukee html lang). Hinnat, paikat ja logiikka ovat samat kaikissa kielissä. */
  function monikko(n, yksikko, monikko_) { return n + ' ' + (n === 1 ? yksikko : monikko_); }
  var KIELI = {
    fi: {
      admin: function (n) { return monikko(n, 'hallintokäyttäjä', 'hallintokäyttäjää'); },
      worker: function (n) { return monikko(n, 'työntekijä', 'työntekijää'); },
      lisaAdmin: function (n) { return monikko(n, 'hallintopaikka', 'hallintopaikkaa'); },
      lisaWorker: function (n) { return monikko(n, 'työntekijäpaikka', 'työntekijäpaikkaa'); },
      hallintoEnintaan: function (n) { return 'Hallintokäyttäjiä enintään ' + n; },
      ja: ' ja ', kk: ' / kk, alv 0 %', kayttoonotto: 'Käyttöönotto: ', hintaAuki: 'hinta auki', suositeltu: 'Suositeltu paketti. ',
      sisaltaa: function (a, w) { return 'Sisältää ' + a + ' ja ' + w + '.'; },
      tarjousOtsikko: 'HallaLink tarjouspyyntö',
      tarjousRunko: function (a, w, nimi, hinta, ko) { return 'Hallintokäyttäjät: ' + a + '\r\nTyöntekijät: ' + w + '\r\nEhdotettu paketti: ' + nimi + '\r\nKuukausihinta: ' + hinta + ' € (alv 0 %)\r\nKäyttöönotto: ' + ko; },
      kuulutus: function (nimi, hinta) { return 'Edullisin vaihtoehto: ' + nimi + ', ' + hinta + ' euroa kuukaudessa, alv 0 %.'; },
      reKayttajat: /Käyttäjät:\s*(\d+)\s*hallinto\s*\+\s*(\d+)\s*työntekijää/, reKayttoonotto: /Käyttöönotto:\s*(\d[\d\s\u00a0]*)\s*€/,
      reEiTarjousta: /Ei tarjouslaskentaa/, reHintaAuki: /hinta auki/, reLisa: /Lisäpaikka:\s*hallinto\s*(\d+)\s*€\/kk,\s*työntekijä\s*(\d+)\s*€\/kk/
    },
    en: {
      admin: function (n) { return monikko(n, 'admin user', 'admin users'); },
      worker: function (n) { return monikko(n, 'worker', 'workers'); },
      lisaAdmin: function (n) { return monikko(n, 'admin seat', 'admin seats'); },
      lisaWorker: function (n) { return monikko(n, 'worker seat', 'worker seats'); },
      hallintoEnintaan: function (n) { return 'Up to ' + n + ' ' + (n === 1 ? 'admin user' : 'admin users'); },
      ja: ' and ', kk: ' / month, excl. VAT', kayttoonotto: 'Setup: ', hintaAuki: 'price on request', suositeltu: 'Recommended plan. ',
      sisaltaa: function (a, w) { return 'Includes ' + a + ' and ' + w + '.'; },
      tarjousOtsikko: 'HallaLink quote request',
      tarjousRunko: function (a, w, nimi, hinta, ko) { return 'Admin users: ' + a + '\r\nWorkers: ' + w + '\r\nSuggested plan: ' + nimi + '\r\nMonthly price: ' + hinta + ' € (excl. VAT)\r\nSetup: ' + ko; },
      kuulutus: function (nimi, hinta) { return 'Lowest price option: ' + nimi + ', ' + hinta + ' euros per month, excl. VAT.'; },
      reKayttajat: /Users:\s*(\d+)\s*admins?\s*\+\s*(\d+)\s*workers?/, reKayttoonotto: /Setup:\s*(\d[\d\s\u00a0]*)\s*€/,
      reEiTarjousta: /No quote calculator/, reHintaAuki: /price on request/, reLisa: /Extra seat:\s*admin\s*(\d+)\s*€\/month,\s*worker\s*(\d+)\s*€\/month/
    }
  };
  function kieliOlio(k) { return KIELI[k] || KIELI.fi; }
  function pNimi(p, k) { return k === 'en' && p.nimiEn ? p.nimiEn : p.nimi; }
  function adminTeksti(n, k) { return kieliOlio(k).admin(n); }
  function workerTeksti(n, k) { return kieliOlio(k).worker(n); }
  function euro(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0€'; }

  function nimiTeksti(t, k) {
    var K = kieliOlio(k), osat = [];
    if (t.lisaAdmins > 0) osat.push(K.lisaAdmin(t.lisaAdmins));
    if (t.lisaWorkers > 0) osat.push(K.lisaWorker(t.lisaWorkers));
    return pNimi(t.paketti, k) + (osat.length ? ' + ' + osat.join(K.ja) : '');
  }
  function erittelyTeksti(t, lisa, k) {
    var K = kieliOlio(k), p = t.paketti;
    if (!t.lisaAdmins && !t.lisaWorkers) return K.sisaltaa(K.admin(p.admins), K.worker(p.workers));
    var s = pNimi(p, k) + ' ' + euro(p.hinta);
    if (t.lisaAdmins) s += ' + ' + t.lisaAdmins + '\u00a0\u00d7\u00a0' + euro(lisa.admin);
    if (t.lisaWorkers) s += ' + ' + t.lisaWorkers + '\u00a0\u00d7\u00a0' + euro(lisa.worker);
    return s;
  }
  /* Hinnastokortin aina nakyva luettelo: luvut vain TAULUKOSTA. Tyhja merkkijono varailee rivin korkeuden. */
  function korttiRivit(p, k) {
    var K = kieliOlio(k), raja = '', huom = '', workerRivi = '';
    if (p.adminsMax == null) raja = k === 'en' ? 'No admin user limit' : 'Ei hallintokäyttäjärajaa';
    else raja = K.hallintoEnintaan(p.adminsMax);
    if (p.lisapaikat === false && p.workers === 0) workerRivi = k === 'en' ? 'No worker seats' : 'Ei työntekijäpaikkoja';
    else workerRivi = p.workers == null ? '' : K.worker(p.workers);
    if (p.ominaisuudet && p.ominaisuudet.tarjouslaskenta === false) huom = k === 'en' ? 'No quote calculator' : 'Ei tarjouslaskentaa';
    return [
      { luokka: 'pc-paikat-a', teksti: p.admins == null ? '' : K.admin(p.admins) },
      { luokka: 'pc-paikat-w', teksti: workerRivi },
      { luokka: 'pc-raja', teksti: raja },
      { luokka: 'pc-kaytto', teksti: p.kayttoonotto == null ? '' : K.kayttoonotto + euro(p.kayttoonotto) },
      { luokka: 'pc-huom', teksti: huom }
    ];
  }

  /* Lisäosio: aina kolme riviä kaikissa korteissa. Ilman lisäyksiä Ei-rivit ja summa 0. Lisäyksissä nykyinen plus-teksti, summa on paketin laskettu hinta. */
  function lisanaRiviTeksti(r) {
    if (!r) return '';
    if (typeof r === 'string') return r;
    return (r.etu || '') + (r.sulut || '');
  }
  function paketinLisat(p, admins, workers, lisa) {
    if (!p || p.hinta === null || p.hinta === undefined) return { kelpaa: false, lisaAdmins: 0, lisaWorkers: 0, hinta: 0 };
    if (p.lisapaikat === false && (admins > p.admins || workers > p.workers)) return { kelpaa: false, lisaAdmins: 0, lisaWorkers: 0, hinta: 0 };
    if (p.adminsMax != null && admins > p.adminsMax) return { kelpaa: false, lisaAdmins: 0, lisaWorkers: 0, hinta: 0 };
    var la = Math.max(0, admins - p.admins), lw = Math.max(0, workers - p.workers);
    var hinta = p.hinta + la * lisa.admin + lw * lisa.worker;
    return { kelpaa: true, lisaAdmins: la, lisaWorkers: lw, hinta: (la || lw) ? hinta : 0 };
  }
  function lisanaRivit(t, lisa, k) {
    var la = t && t.lisaAdmins ? t.lisaAdmins : 0;
    var lw = t && t.lisaWorkers ? t.lisaWorkers : 0;
    var K = kieliOlio(k);
    var rivit = [];
    if (la > 0) rivit.push({ etu: '+' + K.admin(la) + ' ', sulut: '(' + la + '\u00a0\u00d7\u00a0' + euro(lisa.admin) + ')' });
    else rivit.push(k === 'en' ? 'No extra admins' : 'Ei lisäpääkäyttäjiä');
    if (lw > 0) rivit.push({ etu: '+' + K.worker(lw) + ' ', sulut: '(' + lw + '\u00a0\u00d7\u00a0' + euro(lisa.worker) + ')' });
    else rivit.push(k === 'en' ? 'No extra workers' : 'Ei lisätyöntekijöitä');
    var summa = (la || lw) ? (t && t.hinta ? t.hinta : 0) : 0;
    rivit.push({ etu: k === 'en' ? 'Total ' : 'Yhteensä ', sulut: euro(summa) + (k === 'en' ? '/month' : '/kk') });
    return {
      otsikko: k === 'en' ? 'Added to your selection' : 'Lisänä valintasi mukaan',
      rivit: rivit,
      yhteensa: summa,
      nayta: true
    };
  }

  /* Tuloskortin luettelorivit: lisapaikat jos niita on, muuten paketin sisaltyvat paikat; kayttoonotto aina.
     Tyhja merkkijono, kun arvo on 0. Kolme paikkaa on aina varattu, jotta korkeus ei vaihtele. */
  function tulosRivit(t, k) {
    var K = kieliOlio(k), rivit = ['', '', ''];
    var ta = (t.tarveAdmins != null) ? t.tarveAdmins : (t.paketti.admins + t.lisaAdmins), tw = (t.tarveWorkers != null) ? t.tarveWorkers : (t.paketti.workers + t.lisaWorkers);
    /* Valinta 5.12.: "Yhteensä 8 hallintokäyttäjää ja 100 työntekijää" / "Total: 8 admin users and 100 workers"
       (sivun termit admin() ja worker(), ei hallintopaikka/työntekijäpaikka, jotta lisäpaikkoja ei lueta paketin sisällöksi). */
    rivit[0] = (k === 'en' ? 'Total: ' : 'Yhteensä ') + K.admin(ta) + K.ja + K.worker(tw);
    if (t.lisaAdmins || t.lisaWorkers) {
      var osat = [];
      if (t.lisaAdmins > 0) osat.push('+' + K.admin(t.lisaAdmins));
      if (t.lisaWorkers > 0) osat.push('+' + K.worker(t.lisaWorkers));
      rivit[1] = (k === 'en' ? 'Extra seats: ' : 'Lisäpaikat: ') + osat.join(', ');
    }
    rivit[2] = K.kayttoonotto + (t.paketti.kayttoonotto === null ? K.hintaAuki : euro(t.paketti.kayttoonotto));
    return rivit;
  }

  /* Pienin hinta taulukosta (hero: Alkaen / From). Null-hintaiset jätetään pois. */
  function pienin(taulukko) {
    var h = taulukko.paketit.filter(function (p) { return p.hinta !== null; }).map(function (p) { return p.hinta; });
    return Math.min.apply(null, h);
  }

  /* Testikäyttöön: vertaa HTML:n hinnastokortit taulukkoon. Palauttaa löytyneet erot (tyhjä lista = kortit vastaavat taulukkoa). */
  function vertaaKortit(doc, taulukko, k) {
    var K = kieliOlio(k), erot = [], kortit = doc.querySelectorAll('#hinnasto .ptgrid .tc'), i, p, kt, nimet = [];
    if (kortit.length !== taulukko.paketit.length) erot.push('Kortteja ' + kortit.length + ', taulukossa ' + taulukko.paketit.length);
    for (i = 0; i < kortit.length; i++) {
      kt = kortit[i];
      var nimi = (kt.querySelector('.live h3') || {}).textContent, amt = (kt.querySelector('.live .amt') || {}).textContent || '';
      nimet.push(nimi);
      p = taulukko.paketit[i];
      if (!p || pNimi(p, k) !== nimi) { erot.push('Järjestys tai nimi, kortti ' + i + ': ' + nimi); continue; }
      var m = /^\s*(\d[\d\s\u00a0]*)\s*€/.exec(amt);
      if (p.hinta === null) { if (!K.reHintaAuki.test(amt) || m) erot.push(nimi + ': hinnan paikalla pitää lukea ' + K.hintaAuki); }
      else if (!m || parseInt(m[1].replace(/\D/g, ''), 10) !== p.hinta) erot.push(nimi + ': hinta ' + amt.trim() + ' vs ' + p.hinta);
      var odotus = korttiRivit(p, k), lista = kt.querySelector('.live .pc-lista'), j, li, od;
      if (!lista) erot.push(nimi + ': luettelo puuttuu');
      else {
        for (j = 0; j < odotus.length; j++) {
          od = odotus[j];
          li = lista.querySelector('.' + od.luokka);
          var saatu = li ? li.textContent : '';
          if (!li) erot.push(nimi + ': rivi ' + od.luokka + ' puuttuu');
          else if (saatu !== od.teksti) erot.push(nimi + ': ' + od.luokka + ' "' + saatu + '" vs "' + od.teksti + '"');
        }
        if (kt.querySelector('.live .more')) erot.push(nimi + ': vanha .more-lista on yha kortissa');
      }
      var eiTarjousta = K.reEiTarjousta.test(kt.querySelector('.live').textContent);
      if (eiTarjousta === p.ominaisuudet.tarjouslaskenta) erot.push(nimi + ': tarjouslaskenta-maininta ei vastaa taulukkoa (taulukossa ' + p.ominaisuudet.tarjouslaskenta + ')');
      var listaTeksti = ((lista || {}).textContent || '');
      if (p.adminsMax == null) {
        if (listaTeksti.indexOf('enintään') >= 0 || listaTeksti.indexOf('Up to') >= 0) erot.push(nimi + ': rajarivi ei kuulu pakettiin ilman ylarajaa');
      } else if (p.adminsMax === p.admins) {
        if (listaTeksti.indexOf(K.admin(p.adminsMax)) < 0) erot.push(nimi + ': rajariviltä puuttuu ' + K.admin(p.adminsMax));
      } else if (listaTeksti.indexOf(K.hallintoEnintaan(p.adminsMax)) < 0) {
        erot.push(nimi + ': rajariviltä puuttuu ' + K.hallintoEnintaan(p.adminsMax));
      }
    }
    var hero = doc.getElementById('hl-alkaen'), minH = pienin(taulukko);
    if (!hero || hero.textContent.trim() !== String(minH)) erot.push('Hero Alkaen-hinta ' + (hero ? hero.textContent : 'puuttuu') + ' vs taulukon pienin ' + minH);
    var teksti = '';
    doc.querySelectorAll('#hinnasto .note').forEach(function (n) { teksti += ' ' + n.textContent; });
    var l = K.reLisa.exec(teksti);
    if (!l || +l[1] !== taulukko.lisapaikat.admin || +l[2] !== taulukko.lisapaikat.worker) erot.push('Lisäpaikkahinnat eivät vastaa taulukkoa');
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
    var data = { paketit: taulukko.paketit.map(function (p) { var o = {}; for (var k in p) o[k] = p[k]; return o; }), lisa: taulukko.lisapaikat };
    var kortit = doc.querySelectorAll('#hinnasto .ptgrid .tc');
    data.paketit.forEach(function (p) {
      for (var i = 0; i < kortit.length; i++) { var h = kortit[i].querySelector('.live h3'); if (h && h.textContent.trim() === pNimi(p, k)) p.elementti = kortit[i]; }
    });
    var heroHinta = doc.getElementById('hl-alkaen'); if (heroHinta) heroHinta.textContent = String(pienin(taulukko));
    var laskettavat = data.paketit.filter(function (p) { return p.hinta !== null; });
    var sa = doc.getElementById('pc-admin'), sw = doc.getElementById('pc-worker');
    var eNimi = doc.getElementById('pc-nimi'), eHintaTeksti = doc.getElementById('pc-hinta-teksti');
    var eRiviA = doc.getElementById('pc-rivi-a'), eRiviW = doc.getElementById('pc-rivi-w'), eKo = doc.getElementById('pc-kayttoonotto'), eNappi = doc.getElementById('pc-tarjous');
    var live = doc.getElementById('pc-live'), tulos = doc.getElementById('pc-tulos'), eRulla = doc.getElementById('pc-hinta-rulla');
    /* Yhteysosoite sivun omasta mailto-linkistä (hero: Pyydä esittely tai Request a demo), ei kirjoitettu tähän. Sivulla ei ole lomaketta. */
    var osoite = '', linkit = doc.querySelectorAll('a[href^="mailto:"]'), li;
    for (li = 0; li < linkit.length && !osoite; li++) if (!juuri.contains(linkit[li])) osoite = linkit[li].getAttribute('href').slice(7).split('?')[0];
    var iso = laskettavat[laskettavat.length - 1], ajastin = null, viimeViesti = '', viimeisin = null, odottava = null;
    data.paketit.forEach(function (p) {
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

    /* Varavärit, jos --frost puuttuu: --hdr (:root) sekä section.alt-osion --panel ja --bg. Täyttö käyttää --frost-liukuväriä. */
    var rootCs = getComputedStyle(doc.documentElement), alt = doc.querySelector('section.alt'), altCs = alt ? getComputedStyle(alt) : null;
    var varit = [(rootCs.getPropertyValue('--hdr') || '#0B2A5B').trim() || '#0B2A5B',
      (altCs && altCs.getPropertyValue('--panel').trim()) || '#1A4374', (altCs && altCs.getPropertyValue('--bg').trim()) || '#24527F'];
    var rm = (typeof matchMedia === 'function') ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

    var liukuA = new Liuku(sa, varit), liukuW = new Liuku(sw, varit);
    var rullaA = new Rulla(doc.getElementById('pc-admin-arvo'), 2, '', false);
    var rullaW = new Rulla(doc.getElementById('pc-worker-arvo'), 3, '', false);
    var rullaH = new Rulla(eRulla, 4, '<span class="od-eur">\u00a0€</span>', 0.5, true);
    var korostettu = null, pulssi = 0, kayttajaKayttiLaskuria = false, ohjelmallinenAsetus = false;
    var kaynnissa = false, edellinen = null, tila = { ruutuja: 0, asettui: 0, kaynnistyksia: 0, kaynnissa: false };

    /* Tarjouspyynnön viesti: määrät, paketti ja hinta. */
    function viesti_(t, a, w) {
      var rivitM = tulosRivit(t, k);
      var hintaRivi = k === 'en' ? ('Monthly price: ' + t.hinta + ' € (excl. VAT)') : ('Kuukausihinta: ' + t.hinta + ' € (alv 0 %)');
      var osatM = [pNimi(t.paketti, k), rivitM[0]];
      if (rivitM[1]) osatM.push(rivitM[1]);
      osatM.push(hintaRivi);
      osatM.push(rivitM[2]);
      var runko = osatM.join('\r\n');
      return 'mailto:' + osoite + '?subject=' + encodeURIComponent(K.tarjousOtsikko) + '&body=' + encodeURIComponent(runko);
    }
    /* Korttien korostus heti arvon muuttuessa: vain luokan vaihto, CSS animoi opacityn ja transformin. */
    function korosta(t) {
      data.paketit.forEach(function (p) {
        if (!p.elementti) return;
        var oma = p === t.paketti;
        if (oma) p.elementti.classList.add('suositus');
        else p.elementti.classList.remove('suositus');
        if (kayttajaKayttiLaskuria && oma) p.elementti.classList.add('pc-laskuri-suositus');
        else p.elementti.classList.remove('pc-laskuri-suositus');
        p.elementti.setAttribute('aria-pressed', oma ? 'true' : 'false');
      });
      korostettu = t.paketti;
    }
    /* Maarat TAULUKKO-tietueen admins- ja workers-kentista (lahde: paketit, sama olio kuin laske()). */
    function asetaSaatimet(p) {
      if (p.admins === null || p.admins === undefined || p.workers === null || p.workers === undefined) return;
      ohjelmallinenAsetus = true;
      sa.value = String(p.admins);
      sw.value = String(p.workers);
      sa.dispatchEvent(new Event('input', { bubbles: true }));
      ohjelmallinenAsetus = false;
    }
    function vieritaLaskuriin() {
      if (typeof matchMedia !== 'function' || !matchMedia('(max-width:759px)').matches) return;
      var otsikko = doc.getElementById('pc-otsikko') || juuri;
      if (!otsikko) return;
      var hdr = doc.querySelector('header.top');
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
      var href = viesti_(t, parseInt(sa.value, 10), parseInt(sw.value, 10));
      data.paketit.forEach(function (p) {
        if (!p.elementti) return;
        var a = p.elementti.querySelector('.live .pc-kortti-tarjous a');
        if (!a) return;
        var oma = p === t.paketti;
        a.setAttribute('href', href);
        a.setAttribute('tabindex', oma ? '0' : '-1');
        a.setAttribute('aria-hidden', oma ? 'false' : 'true');
      });
    }
    /* v3: tekstit kirjoitetaan heti arvon muuttuessa. Kirjoitus vain, jos teksti muuttuu. Tekstilaatikoiden koko on varattu CSS:ssä
       (hl-laskuri-v3-tyylilohko, contain: size layout), joten muutos ei muuta laatikon, korttien eikä sivun korkeutta. */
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
      var a = parseInt(sa.value, 10), w = parseInt(sw.value, 10);
      data.paketit.forEach(function (p) {
        if (!p.elementti) return;
        var oma = p === t.paketti, lisat = paketinLisat(p, a, w, data.lisa);
        var d = lisanaRivit({ lisaAdmins: lisat.lisaAdmins, lisaWorkers: lisat.lisaWorkers, hinta: lisat.hinta }, data.lisa, k);
        aseta_(p.merkki, (kayttajaKayttiLaskuria && oma) ? K.suositeltu : '');
        if (p.lisana) p.lisana.forEach(function (el) { taytaLisana(el, d); });
      });
      var dt = t.tarjous ? 'yli' : t.lisaAdmins || t.lisaWorkers ? 'lisapaikat' : 'paketti';
      if (tulos.getAttribute('data-tila') !== dt) tulos.setAttribute('data-tila', dt);
      aseta_(eNimi, pNimi(t.paketti, k));
      aseta_(eHintaTeksti, euro(t.hinta) + K.kk);
      var rivit = tulosRivit(t, k);
      aseta_(eRiviA, rivit[0]);
      aseta_(eRiviW, rivit[1]);
      aseta_(eKo, rivit[2]);
      if (eRiviA) eRiviA.setAttribute('aria-hidden', rivit[0] ? 'false' : 'true');
      if (eRiviW) eRiviW.setAttribute('aria-hidden', rivit[1] ? 'false' : 'true');
      eNappi.setAttribute('href', viesti_(t, a, w));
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
      var a = liukuA.askel(dt), b = liukuW.askel(dt), c = rullaA.askel(ts), d = rullaW.askel(ts), e = rullaH.askel(ts);
      if (a || b || c || d || e) { requestAnimationFrame(ruutu); return; }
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
      liukuA.kohde(true); liukuW.kohde(true);
      [rullaA, rullaW, rullaH].forEach(function (r) { r.pos.forEach(function (t) { t.kohde(t.loppu, true); }); r.nak.forEach(function (t) { t.kohde(t.loppu, true); }); r.kirjoita(); });
      if (viimeisin) { kirjoitaTekstit(viimeisin); pulssita(); }
    }

    function paivita(kevyt) {
      var a = parseInt(sa.value, 10), w = parseInt(sw.value, 10);
      var t = laske(a, w, data.paketit, data.lisa), viesti, heti = kevyt === true || rm.matches;
      viimeisin = t;
      sa.setAttribute('aria-valuetext', K.admin(a)); sw.setAttribute('aria-valuetext', K.worker(w));
      liukuA.kohde(heti); liukuW.kohde(heti);
      rullaA.aseta(a, heti); rullaW.aseta(w, heti);
      rullaH.aseta(t.hinta, heti);
      korosta(t);
      kirjoitaTekstit(t);
      if (heti) { pulssita(); if (kaynnissa) ohita(); }
      else kaynnista();
      viesti = K.kuulutus(pNimi(t.paketti, k), t.hinta);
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
    /* Painike: viesti rakennetaan vielä klikkaushetkellä nykyisistä arvoista */
    eNappi.addEventListener('click', function () { var a = parseInt(sa.value, 10), w = parseInt(sw.value, 10); eNappi.setAttribute('href', viesti_(laske(a, w, data.paketit, data.lisa), a, w)); });
    [sa, sw].forEach(function (el) {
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
    data.paketit.forEach(function (p) {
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
    rullaA.alusta(+sa.value, FYSIIKKA.rullaArvo); rullaW.alusta(+sw.value, FYSIIKKA.rullaArvo); rullaH.alusta(0, FYSIIKKA.rullaHinta);
    paivita(true);
    juuri.classList.add('pc-v2');
    return { kieli: k, data: data, paivita: paivita, ohita: ohita, varit: liukuA.liukuvari || varit, osoite: osoite, viesti: viesti_, liukusaatimet: [liukuA, liukuW], tila: function () { return { ruutuja: tila.ruutuja, asettui: tila.asettui, kaynnistyksia: tila.kaynnistyksia, kaynnissa: tila.kaynnissa }; } };
  }

  var api = { KIELI: KIELI, TAULUKKO: TAULUKKO, FYSIIKKA: FYSIIKKA, pienin: pienin, laske: laske, vertaaKortit: vertaaKortit, alusta: alusta, nimiTeksti: nimiTeksti, erittelyTeksti: erittelyTeksti, tulosRivit: tulosRivit, korttiRivit: korttiRivit, lisanaRivit: lisanaRivit, lisanaRiviTeksti: lisanaRiviTeksti, paketinLisat: paketinLisat, euro: euro, adminTeksti: adminTeksti, workerTeksti: workerTeksti, pNimi: pNimi, instanssi: null };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { api.instanssi = alusta(document); });
    else api.instanssi = alusta(document);
  }
  return api;
});
