// « Ma journée » : le temps qu'il fait, les petits services des voisins, et les activités calmes de l'île (pêche, potager, papillons, musée).
// Comme rose.js et calendrier.js, il ne connaît l'écran que par les outils que index.js lui donne.
import { $, pluriel, typo } from '../core/outils.js';
import { modeDev } from '../core/config.js';
import { S, sprite, bati } from '../core/tuiles.js';
import { BATIMENTS, trouver, estDebloque } from './regles.js';
import { VOISINS, MERCIS, TOUS_LES, texteService, butService, avancementService, etoilesService, rendreService, servicesRestants } from './services.js';
import { TEMPS, VOEUX, previsions, surprise } from './meteo.js';
import { APPATS_MAX, COLLECTIONS, combien, papillonsRestants, mursAuJardin, etatCarre } from './nature.js';
import { ICONE } from './icones.js';

const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const majuscule = (t) => t[0].toUpperCase() + t.slice(1);

/**
 * @param {object} o  etat(), scene(), saison(), temps() (meteo.js), nuit(), fenetre(), fermer(), dire(), guider(), sauver(), majHud(), vibrer(),
 *   crediter({ etoiles, pieces }), aller(jeu), decorer(type), batir(type), pecher(), jardiner(), musee(), montrerPapillon(), icone(res, taille), feter()
 */
export function creerJournee(o) {
  const E = () => o.etat();
  const iconeTemps = () => { const { id } = o.temps(); return ICONE[{ clair: o.nuit() > 0.6 ? 'lune' : 'soleil', etoiles: 'filante' }[id] || id]; };
  const recompense = (r) => [['etoiles', r.etoiles], ['pieces', r.pieces]].filter(([, n]) => n).map(([res, n]) => `<span class="prix"><b>+${n}</b>${o.icone(res, 22)}</span>`).join('');

  /** Le bouton d'un service : ce qu'il reste à faire, ou « C'est fait ! ». */
  function boutonService(x, i) {
    const a = avancementService(E(), x);
    if (x.fait) return `<span class="service-merci">${ICONE.coche} Merci !</span>`;
    if (a.pret) return `<button class="petit-bouton vert" data-rendre="${i}">${x.t === 'donner' ? 'Donner' : 'C’est fait !'}</button>`;
    if (x.t === 'donner') return '<span class="petit">Pas encore assez</span>';
    return `<button class="petit-bouton orange" data-faire="${i}">${{ decor: 'La poser', pecher: 'Pêcher', cueillir: 'Au potager', papillon: 'Le voir', jouer: 'Jouer' }[x.t]}</button>`;
  }
  function carteService(x, i) {
    const v = VOISINS[x.qui], a = avancementService(E(), x), dessin = x.t === 'decor' ? sprite(S.decor[x.decor], 34) : '';
    return `<li class="service ${x.fait ? 'fait' : a.pret ? 'pret' : ''}">
      <span class="service-tete">${sprite(S.habitant(v.v, 0), 64)}<b>${v.nom}</b></span>
      <div class="service-mot"><p class="bulle-voisin">${x.fait ? MERCIS[i % MERCIS.length] : texteService(x)}</p>
        <p class="service-but">${dessin}<span>${butService(x)}${a.n > 1 && !x.fait ? ` <b>(${a.fait}/${a.n})</b>` : ''}</span></p></div>
      <div class="service-suite">${x.fait ? '' : recompense({ etoiles: etoilesService(x) })}${boutonService(x, i)}</div></li>`;
  }
  function tuiles() {
    const e = E(), t = Date.now(), p = trouver(e, 'potager'), m = trouver(e, 'musee'), murs = mursAuJardin(e, t), pousses = e.nature.jardin.filter((c) => etatCarre(c, t) === 'pousse').length, ailes = papillonsRestants(e);
    const vus = Object.keys(COLLECTIONS).reduce((s, c) => s + combien(e, c).vus, 0);
    const tuile = (id, image, nom, sous, compte = 0) => `<button class="activite" data-activite="${id}">${image}<span><b>${nom}</b><small>${sous}</small></span>${compte ? `<i class="compte">${compte}</i>` : ''}</button>`;
    return [
      tuile('pecher', sprite(S.bouchon, 46), 'La pêche', e.nature.appats ? `${pluriel(e.nature.appats, 'appât')}${e.nature.appats >= APPATS_MAX ? ' : c’est plein' : ''}` : 'Plus d’appâts aujourd’hui'),
      p?.c.niveau > 0 ? tuile('jardiner', bati('potager', p.c.niveau, 46), 'Le potager', murs ? `${murs} à cueillir` : pousses ? `${pluriel(pousses, 'plante')} qui ${pousses > 1 ? 'poussent' : 'pousse'}` : 'À vos graines !', murs)
        : tuile('batir-potager', bati('potager', 1, 46), 'Le potager', p ? 'En construction' : estDebloque(e, 'potager') ? 'À construire' : `Dès ${BATIMENTS.potager.debloque} de beauté`),
      tuile('papillon', sprite(S.nature[e.nature.visiteurs.find(Boolean) || 'citron'], 46), 'Les papillons', ailes ? `${ailes} sur l’île` : 'Ils reviendront demain', 0),
      tuile('musee', bati('musee', Math.max(1, m?.c.niveau || 1), 46), m?.c.niveau > 0 ? 'Le musée' : 'Mes collections', `${pluriel(vus, 'trouvaille')}`),
    ].join('');
  }
  function corps() {
    const e = E(), d = new Date(), temps = o.temps(), reste = TOUS_LES - (e.services.faits % TOUS_LES);
    const liste = e.services.liste.map(carteService).join('');
    return `<div class="journee-ciel"><span class="ciel-ic">${iconeTemps()}</span><p><b>${majuscule(JOUR.format(d))} · ${TEMPS[temps.id].nom}</b><br>${temps.id === 'clair' ? previsions(d, o.saison()) : TEMPS[temps.id].phrase}</p></div>
      <div class="journee-colonnes"><section><h4>Les petits services</h4>
        ${liste ? `<ul class="services">${liste}</ul><p class="petit">Encore ${pluriel(reste, 'service')} pour un paquet de pièces de puzzle. Pas envie ? Rien n’est perdu : demain, d’autres voisins passeront.</p>` : '<p class="petit">Construisez votre première maison : les voisins viendront vous voir !</p>'}</section>
        <section><h4>Les activités calmes</h4><div class="activites">${tuiles()}</div></section></div>
      ${modeDev() ? `<p class="journee-essai"><small>Essayer (mode développeur) :</small> ${Object.entries(TEMPS).map(([id, x]) => `<button class="petit-bouton ${e.meteo.essai === id ? 'violet' : 'gris'}" data-temps="${id}">${x.nom}</button>`).join(' ')}</p>` : ''}`;
  }

  async function rendre(i) {
    const x = E().services.liste[i], r = rendreService(E(), i);
    if (!r) return;
    o.crediter(r);
    o.sauver();
    o.vibrer(20);
    o.feter();
    const v = VOISINS[x.qui];
    o.dire(`<b>${v.nom}</b> : « ${MERCIS[Math.floor(Math.random() * MERCIS.length)]} » +${r.etoiles} ★${r.pieces ? `, et ${pluriel(r.pieces, 'pièce')} de puzzle !` : ''}`, 5000);
    o.majHud();
  }
  /** On emmène la joueuse au bon endroit. */
  function faire(x) {
    if (x.t === 'decor') return o.decorer(x.decor, x.bat);
    if (x.t === 'pecher') return o.pecher();
    if (x.t === 'cueillir') return o.jardiner();
    if (x.t === 'papillon') return o.montrerPapillon();
    if (x.t === 'jouer') return o.aller(x.jeu);
  }

  async function ouvrir() {
    const fond = $('#ile-fenetre', o.scene());
    let suite = null;
    const partir = (f) => { suite = f; o.fermer(); };
    const redessiner = () => { const c = $('.panneau-corps', fond); if (c) { const y = c.scrollTop; c.innerHTML = typo(corps()); c.scrollTop = y; } };
    const surClic = async (ev) => {
      const b = ev.target.closest('button[data-rendre], button[data-faire], button[data-activite], button[data-temps]');
      if (!b) return;
      const { rendre: r, faire: f, activite: a, temps: t } = b.dataset;
      if (r !== undefined) { await rendre(Number(r)); return redessiner(); }
      if (f !== undefined) return partir(() => faire(E().services.liste[Number(f)]));
      if (t) { if (E().meteo.essai === t) delete E().meteo.essai; else { E().meteo.essai = t; E().meteo.voeu = E().meteo.arc = null; } o.sauver(); o.majHud(); return redessiner(); }
      if (a === 'pecher') return partir(o.pecher);
      if (a === 'jardiner') return partir(o.jardiner);
      if (a === 'batir-potager') return partir(() => o.batir('potager'));
      if (a === 'papillon') return partir(o.montrerPapillon);
      if (a === 'musee') return partir(o.musee);
    };
    fond.addEventListener('click', surClic);
    const p = o.fenetre({ titre: 'Ma journée', large: true, classe: 'journee', corps: corps(), boutons: [] });
    await p;
    fond.removeEventListener('click', surClic);
    return suite?.();
  }

  /** Touché : une étoile filante (un vœu), ou le pied de l'arc-en-ciel. */
  function surpriseDuCiel(genre) {
    const n = surprise(E(), genre, new Date());
    if (!n) return;
    o.crediter({ etoiles: n });
    o.sauver();
    o.vibrer(20);
    o.dire(genre === 'voeu' ? `Vous faites un vœu… <b>+${n} ★</b><br><small>${VOEUX[Math.floor(Math.random() * VOEUX.length)]}</small>` : `Au pied de l’arc-en-ciel : un petit chaudron ! <b>+${n} ★</b>`, 6000);
    o.majHud();
  }

  return {
    ouvrir, rendre, surpriseDuCiel,
    /** Toucher un voisin qui attend : si c'est prêt on le lui rend tout de suite, sinon on ouvre la journée. */
    toucherVoisin(i) {
      const x = E().services.liste[i];
      return x && x.t !== 'donner' && avancementService(E(), x).pret ? rendre(i) : ouvrir();
    },
    /** Les voisins qui attendent, pour monde.js. */
    demandes: () => E().services.liste.map((x, i) => ({ rang: i, i, v: VOISINS[x.qui].v, pret: avancementService(E(), x).pret, fait: x.fait })).filter((x) => !x.fait),
    pastille() {
      const n = servicesRestants(E()), prets = E().services.liste.filter((x) => avancementService(E(), x).pret).length;
      return { html: `<span class="ciel-ic">${iconeTemps()}</span>${n ? `<i class="compte ${prets ? 'pret' : ''}">${prets || n}</i>` : ''}`, texte: `Ma journée. ${TEMPS[o.temps().id].nom}. ${n ? `${pluriel(n, 'voisin')} ${n > 1 ? 'ont' : 'a'} besoin de vous` : 'Tous les services sont rendus'}` };
    },
  };
}
