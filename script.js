// Bulles d'eau qui montent dans les bandeaux
document.querySelectorAll('.hero, .page-hero, .cta-band, .contact, .diff, .faq').forEach(zone => {
  const box = document.createElement('div');
  box.className = 'bubbles';
  const n = zone.classList.contains('hero') ? 18 : 10;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('span');
    const t = 10 + Math.random() * 46;
    b.className = 'bubble';
    b.style.cssText = `width:${t}px;height:${t}px;left:${Math.random() * 100}%;bottom:${-60 + Math.random() * 40}px;` +
      `animation-duration:${10 + Math.random() * 14}s;animation-delay:${-Math.random() * 20}s`;
    box.appendChild(b);
  }
  zone.prepend(box);
});

// Apparition au défilement
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .05, rootMargin: '0px 0px 80px 0px' });
document.querySelectorAll('.reveal').forEach(el => {
  if (el.getBoundingClientRect().top < innerHeight) el.classList.add('on'); // déjà visible à l'écran : tout de suite
  else io.observe(el);
});
// Sécurité : si l'effet ne se déclenche pas (certains écrans/navigateurs), tout s'affiche quand même
setTimeout(() => document.querySelectorAll('.reveal').forEach(el => el.classList.add('on')), 1200);

// Menu mobile + page active
const menu = document.getElementById('menu');
document.querySelector('.burger').addEventListener('click', () => menu.classList.toggle('open'));
const page = location.pathname.split('/').pop() || 'index.html';
menu.querySelectorAll('a').forEach(a => { if (a.getAttribute('href') === page) a.classList.add('active'); });

// Communes desservies : position (lat, lng) + distance et temps PAR LA ROUTE depuis Varces
const VARCES = [45.0917, 5.6806];
const COMMUNES = {
  'Varces-Allières-et-Risset': { pos: VARCES, km: 0, min: 0 },
  'Le Pont-de-Claix': { pos: [45.1236, 5.6981], km: 6.9, min: 9 },
  'Claix': { pos: [45.1203, 5.6731], km: 6.8, min: 8 },
  'Vif': { pos: [45.0553, 5.6714], km: 6.0, min: 9 },
  'Saint-Paul-de-Varces': { pos: [45.0717, 5.6417], km: 4.6, min: 8 },
  'Seyssins': { pos: [45.1550, 5.6869], km: 12.0, min: 11 },
  'Échirolles': { pos: [45.1436, 5.7194], km: 11.3, min: 12 },
  'Seyssinet-Pariset': { pos: [45.1789, 5.6922], km: 13.4, min: 13 },
  'Grenoble': { pos: [45.1885, 5.7245], km: 14.8, min: 17 },
  'Eybens': { pos: [45.1478, 5.7503], km: 15.0, min: 15 },
  'Champagnier': { pos: [45.1131, 5.7247], km: 12.9, min: 16 },
  'Jarrie': { pos: [45.1131, 5.7586], km: 15.3, min: 21 },
  'Fontaine': { pos: [45.1928, 5.6856], km: 15.7, min: 17 },
  "Saint-Martin-d'Hères": { pos: [45.1672, 5.7653], km: 16.4, min: 16 },
  'Sassenage': { pos: [45.2050, 5.6650], km: 17.2, min: 19 },
  'Meylan': { pos: [45.2092, 5.7792], km: 21.7, min: 20 }
};
// Déplacement compté en ALLER-RETOUR par la route : moins de 10 km gratuit, 10 à 20 km 5 €, au-delà 10 €
const supplement = kmAller => kmAller * 2 <= 10 ? 0 : kmAller * 2 <= 20 ? 5 : 10;
const simple = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[-'’\s]+/g, ' ').trim();
function volOiseau(a, b) {
  const r = Math.PI / 180;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2));
}
async function chercherJson(url, ms = 7000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw 0; return await r.json(); }
  finally { clearTimeout(t); }
}
// Trajet depuis Varces : distance par la route (service d'itinéraire OSRM), sinon estimation (≈ 1,3 × vol d'oiseau)
const memoTrajets = {};
async function calculerTrajet(lieu, avecTrace) {
  const cle = lieu.nom + (avecTrace ? '+' : '');
  if (memoTrajets[cle]) return memoTrajets[cle];
  const connu = COMMUNES[lieu.nom];
  let km = connu ? connu.km : null, min = connu ? connu.min : null, trace = null;
  if (km !== 0 && (km === null || avecTrace)) {
    try {
      const [la, lo] = lieu.pos;
      const d = await chercherJson(`https://router.project-osrm.org/route/v1/driving/${VARCES[1]},${VARCES[0]};${lo},${la}?overview=${avecTrace ? 'full&geometries=geojson' : 'false'}`);
      const r = d.routes[0];
      if (km === null) { km = r.distance / 1000; min = r.duration / 60; }
      if (avecTrace) trace = r.geometry.coordinates.map(([x, y]) => [y, x]);
    } catch (e) {
      if (km === null) { km = volOiseau(VARCES, lieu.pos) * 1.3; min = km * 1.3 + 4; }
    }
  }
  // km = aller-retour (affiché), min = temps de trajet aller
  const res = { km: Math.round(km * 2), min: km ? Math.max(5, Math.round(min)) : 0, sup: supplement(km), trace };
  return (memoTrajets[cle] = res);
}
const lien = page => document.getElementById('p-' + page) ? '#' + page : page + '.html'; // marche aussi dans le fichier unique
const euros = n => n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
function memoCommune(lieu) { try { sessionStorage.setItem('vitrelis-commune', JSON.stringify(lieu)); } catch (e) {} }
function communeMemo() {
  try {
    const v = sessionStorage.getItem('vitrelis-commune'); if (!v) return null;
    const l = JSON.parse(v); return l && l.nom && l.pos ? l : null;
  } catch (e) { return null; }
}
const lieuConnu = nom => ({ nom, pos: COMMUNES[nom].pos });

// Barre de recherche de commune (communes de la liste + toutes les communes de l'Isère via geo.api.gouv.fr)
function brancherRecherche(bloc, choisir) {
  const champ = bloc.querySelector('input'), liste = bloc.querySelector('.suggestions');
  let propositions = [], actif = -1, minuteur = null, numero = 0;
  const fermer = () => { liste.innerHTML = ''; liste.classList.remove('ouverte'); actif = -1; };
  const afficher = () => {
    if (!propositions.length) {
      liste.innerHTML = champ.value.trim().length >= 2 ? '<li class="vide">Aucune commune trouvée</li>' : '';
      liste.classList.toggle('ouverte', !!liste.innerHTML); return;
    }
    liste.innerHTML = propositions.map((p, i) => `<li role="option" data-i="${i}" class="${i === actif ? 'actif' : ''}">${p.nom}${p.cp ? ` <small>${p.cp}</small>` : ''}</li>`).join('');
    liste.classList.add('ouverte');
  };
  const prendre = p => { champ.value = p.nom; fermer(); choisir({ nom: p.nom, pos: p.pos }); };
  champ.addEventListener('input', () => {
    const q = simple(champ.value); clearTimeout(minuteur); actif = -1;
    if (!q) { propositions = []; fermer(); return; }
    propositions = Object.keys(COMMUNES).filter(n => simple(n).includes(q)).map(n => ({ nom: n, pos: COMMUNES[n].pos }));
    afficher();
    if (q.length < 2) return;
    const n = ++numero;
    minuteur = setTimeout(async () => {
      try {
        const r = await chercherJson(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(champ.value.trim())}&codeDepartement=38&fields=nom,centre,codesPostaux&boost=population&limit=8`, 5000);
        if (n !== numero) return; // une recherche plus récente est en cours
        const deja = new Set(propositions.map(p => simple(p.nom)));
        r.forEach(c => { if (c.centre && !deja.has(simple(c.nom))) propositions.push({ nom: c.nom, cp: (c.codesPostaux || [])[0], pos: [c.centre.coordinates[1], c.centre.coordinates[0]] }); });
        propositions = propositions.slice(0, 8);
        afficher();
      } catch (e) { /* hors ligne : seulement les communes de la liste */ }
    }, 250);
  });
  champ.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!propositions.length) return;
      e.preventDefault(); actif = (actif + (e.key === 'ArrowDown' ? 1 : -1) + propositions.length) % propositions.length; afficher();
    } else if (e.key === 'Enter') {
      e.preventDefault(); if (propositions.length) prendre(propositions[Math.max(actif, 0)]);
    } else if (e.key === 'Escape') fermer();
  });
  liste.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); prendre(propositions[+li.dataset.i]); } });
  champ.addEventListener('blur', () => setTimeout(fermer, 150));
  return champ;
}

// Prévient les autres parties du site (calculateur, formulaire) qu'une commune a été choisie
let majSimulateur = null;
function choisirCommune(lieu) {
  memoCommune(lieu);
  if (majSimulateur) majSimulateur(lieu);
  const ville = document.querySelector('#devis input[name="ville"]');
  if (ville) ville.value = lieu.nom;
}

// Carte satellite (page Zone d'intervention) — Varces + communes colorées selon le coût du déplacement
const COULEURS = { 0: '#2fae74', 5: '#f2b632', 10: '#e0685a' };
const blocCarte = document.getElementById('carte');
if (blocCarte) {
  if (window.L) {
    const carte = L.map(blocCarte, { scrollWheelZoom: false, zoomControl: true }).setView(VARCES, 11);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, attribution: 'Imagerie © Esri, Maxar, Earthstar Geographics'
    }).addTo(carte);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, opacity: .9
    }).addTo(carte);
    // Les 2 zones suivent les routes (et donc le relief) : 10 km et 20 km aller-retour depuis Varces
    let bounds = L.latLngBounds(Object.values(COMMUNES).map(c => c.pos)).pad(.12);
    if (typeof ZONES_ROUTE !== 'undefined') { // zones.js chargé
      const z20 = L.polygon(ZONES_ROUTE[20], { color: '#f2b632', weight: 3, dashArray: '8 6', fillColor: '#f2b632', fillOpacity: .14 }).addTo(carte);
      L.polygon(ZONES_ROUTE[10], { color: '#2fae74', weight: 3, fillColor: '#2fae74', fillOpacity: .25 }).addTo(carte);
      bounds = z20.getBounds().extend(bounds).pad(.03);
    }
    Object.entries(COMMUNES).forEach(([nom, c]) => {
      if (!c.km) return;
      L.circleMarker(c.pos, { radius: 7, color: '#fff', weight: 2, fillColor: COULEURS[supplement(c.km)], fillOpacity: 1 })
        .bindTooltip(`${nom} · ${Math.round(c.km * 2)} km A/R`, { direction: 'top', offset: [0, -8] })
        .on('click', () => window.montrerCommune && montrerCommune(lieuConnu(nom)))
        .addTo(carte);
    });
    L.marker(VARCES, { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) })
      .addTo(carte)
      .bindTooltip('Vitrelis · Varces', { permanent: true, direction: 'top', offset: [0, -14], className: 'etiquette' });
    carte.fitBounds(bounds);
    window.carteVitrelis = { carte, bounds };
  } else {
    blocCarte.innerHTML = '<div class="hors-ligne">📍 Vitrelis est basé à Varces.<br>La carte s\'affiche avec une connexion internet.</div>';
  }
}

// Choix d'une commune (page Zone) : distance par la route, temps, coût du déplacement + itinéraire sur la carte
const boiteTrajet = document.getElementById('trajet');
if (boiteTrajet) {
  let calque = null, demande = 0;
  const champZone = brancherRecherche(document.getElementById('zoneVille'), l => montrerCommune(l));
  window.montrerCommune = async lieu => {
    const n = ++demande;
    document.querySelectorAll('.towns span').forEach(s => s.classList.toggle('sel', s.textContent === lieu.nom));
    if (champZone.value !== lieu.nom) champZone.value = lieu.nom;
    boiteTrajet.innerHTML = `<h3>📍 ${lieu.nom}</h3><p class="trajet-vide">Calcul de l'itinéraire…</p>`;
    const t = await calculerTrajet(lieu, !!window.carteVitrelis);
    if (n !== demande) return;
    const dep = t.sup ? '+' + t.sup + ' €' : 'Inclus';
    boiteTrajet.innerHTML = `
      <h3>📍 ${lieu.nom}</h3>
      <div class="trajet-chiffres">
        <div><b>${t.km ? '≈ ' + t.km + ' km' : 'Sur place'}</b><span>aller-retour par la route</span></div>
        <div><b>≈ ${t.min || 5} min</b><span>de trajet (aller)</span></div>
        <div><b>${dep}</b><span>déplacement</span></div>
      </div>
      <p class="trajet-exemple">Exemple : 6 fenêtres + 1 baie vitrée = 57 €${t.sup ? ' + ' + t.sup + ' € de déplacement' : ', déplacement inclus'} → <strong>${euros(57 + t.sup)}</strong></p>
      <div class="actions">
        <a class="btn btn-primary" href="${lien('tarifs')}">Calculer mon prix</a>
        <a class="btn btn-ghost" href="${lien('contact')}">Devis pour ${lieu.nom}</a>
      </div>`;
    choisirCommune(lieu);
    if (window.carteVitrelis) {
      const { carte } = carteVitrelis;
      if (calque) carte.removeLayer(calque);
      calque = L.layerGroup([
        t.trace ? L.polyline(t.trace, { color: '#fff', weight: 4, opacity: .95 })
                : L.polyline([VARCES, lieu.pos], { color: '#fff', weight: 3, dashArray: '6 8' }),
        L.circleMarker(lieu.pos, { radius: 10, color: '#fff', weight: 3, fillColor: COULEURS[t.sup], fillOpacity: 1 })
          .bindTooltip(lieu.nom + (t.km ? ' · ≈ ' + t.km + ' km A/R' : ''), { permanent: true, direction: 'right', offset: [10, 0], className: 'etiquette' })
      ]).addTo(carte);
      if (t.km) carte.flyToBounds(L.latLngBounds(t.trace || [VARCES, lieu.pos]).pad(.3), { duration: .8 });
    }
  };
  document.querySelectorAll('.towns span').forEach(s => {
    s.setAttribute('role', 'button'); s.tabIndex = 0;
    s.addEventListener('click', () => montrerCommune(lieuConnu(s.textContent)));
    s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); montrerCommune(lieuConnu(s.textContent)); } });
  });
}

// Simulateur de prix (page Tarifs) : part de 0 €, vitres + déplacement, sans minimum
if (document.getElementById('simNet')) {
  const prix = { p: 5, f: 7, d: 10, pf: 15, b: 15, v: 20 }, qte = { p: 0, f: 0, d: 0, pf: 0, b: 0, v: 0 };
  let trajetSim = null, attente = false, demande = 0;
  const calc = () => {
    const vitres = Object.keys(prix).reduce((s, k) => s + qte[k] * prix[k], 0);
    let total = vitres, txt;
    if (!vitres) txt = 'ajoutez vos vitres';
    else if (attente) txt = 'calcul du déplacement…';
    else if (trajetSim) {
      total += trajetSim.sup;
      txt = trajetSim.sup ? `dont ${trajetSim.sup} € de déplacement (≈ ${trajetSim.km} km aller-retour)` : 'déplacement inclus';
    } else txt = 'hors déplacement : indiquez votre commune';
    document.getElementById('simNet').textContent = euros(total);
    document.getElementById('simDep').textContent = txt;
  };
  const champSim = brancherRecherche(document.getElementById('simVille'), l => choisirCommune(l));
  majSimulateur = async lieu => {
    const n = ++demande;
    champSim.value = lieu.nom; attente = true; calc();
    const t = await calculerTrajet(lieu, false);
    if (n !== demande) return;
    trajetSim = t; attente = false; calc();
  };
  champSim.addEventListener('input', () => { if (!champSim.value.trim()) { trajetSim = null; calc(); } });
  document.querySelectorAll('.stepper').forEach(s => {
    const k = s.dataset.k, out = s.querySelector('output'), [moins, plus] = s.querySelectorAll('button');
    moins.onclick = () => { qte[k] = Math.max(0, qte[k] - 1); out.textContent = qte[k]; calc(); };
    plus.onclick = () => { qte[k] = Math.min(50, qte[k] + 1); out.textContent = qte[k]; calc(); };
  });
  const memo = communeMemo(); if (memo) majSimulateur(memo);
  calc();
}

// Formulaire de devis (page Contact) : envoi direct à vitrelis.pro@gmail.com (service Web3Forms),
// sans ouvrir la messagerie du visiteur.
const devis = document.getElementById('devis');
if (devis) {
  const memoVille = communeMemo();
  if (memoVille && !devis.ville.value) devis.ville.value = memoVille.nom; // commune choisie sur la page Zone ou Tarifs
  // Champ SIRET seulement pour les commerces / entreprises
  const blocSiret = devis.querySelector('.siret');
  const majSiret = () => { blocSiret.hidden = !/commerce/i.test(devis.type.value); };
  devis.type.addEventListener('change', majSiret); majSiret();
  devis.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(devis);
    const bouton = devis.querySelector('button[type="submit"]');
    const ok = document.getElementById('formOk'), err = document.getElementById('formErr');
    ok.style.display = err.style.display = 'none';
    bouton.disabled = true; bouton.textContent = 'Envoi en cours…';
    const stop = new AbortController();
    const minuteur = setTimeout(() => stop.abort(), 12000); // on n'attend pas plus de 12 secondes
    try {
      const rep = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        signal: stop.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: '5b1432f2-e42d-43bb-9c6c-3a4c122c5631', // clé publique liée à la boîte Vitrelis
          subject: 'Nouvelle demande de devis Vitrelis',
          from_name: 'Site Vitrelis',
          email: f.get('email'), // sert aussi d'adresse de réponse
          'Nom': f.get('nom'),
          'Téléphone': f.get('tel'),
          'Vous êtes': f.get('type'),
          'Commune': f.get('ville'),
          'Adresse': f.get('adresse'),
          'SIRET': blocSiret.hidden ? '' : f.get('siret'),
          'Besoin': f.get('message')
        })
      });
      const data = await rep.json().catch(() => ({}));
      if (!rep.ok || data.success !== true) throw new Error(data.message || rep.status);
      ok.style.display = 'block';
      devis.reset(); majSiret();
    } catch (x) {
      err.style.display = 'block';
    }
    clearTimeout(minuteur);
    bouton.disabled = false; bouton.textContent = 'Envoyer ma demande';
  });
}
