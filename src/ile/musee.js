// Le musée : les tableaux terminés dans le Puzzle, et les collections de la nature (poissons, papillons, jardin). Avant d'être construit,
// la même fenêtre s'appelle « Mes collections », sans la galerie des tableaux. Règles et cadeaux : nature.js.
import { $, $$, pluriel, typo } from '../core/outils.js';
import { lire } from '../core/stockage.js';
import { modeDev } from '../core/config.js';
import { entrerDans } from '../core/musique.js';
import { S, sprite } from '../core/tuiles.js';
import { DECORS, trouver } from './regles.js';
import { COLLECTIONS, ESPECES, REMERCIEMENTS, especesDe, connu, combien, compteDe, aRecevoir, recevoir, aRegarder, deSaison } from './nature.js';
import { nomSaison } from './activites.js';
import { imagePoisson, page, enCm, robesVues, COLORIS, RARETES } from './poissons.js';
import { chargerCatalogue, imageGardee, quandVisible } from '../games/puzzle/images.js';
import { ICONE } from './icones.js';

/** Les tableaux différents terminés dans le Puzzle, du plus récent au plus ancien : [{ id, date }]. */
export function tableauxFinis() {
  const e = lire(modeDev() ? 'puzzle.dev' : 'puzzle', null);
  return [...(e?.termines || [])].reverse().filter((f, i, tous) => tous.findIndex((x) => x.id === f.id) === i);
}
const ONGLETS = { tableau: 'Tableaux', poisson: 'Poissons', papillon: 'Papillons', jardin: 'Jardin' };
const TITRES = { tableau: 'La galerie des tableaux', ...Object.fromEntries(Object.entries(COLLECTIONS).map(([k, c]) => [k, c.titre])) };
/** Le dessin d'une trouvaille : les poissons ont leur propre planche. */
const image = (id, taille) => (ESPECES[id].genre === 'poisson' ? imagePoisson(id, taille) : sprite(S.nature[id], taille));
const OU = { poisson: { mer: 'En mer', etang: 'Dans un étang' }, papillon: 'Près des fleurs de l’île', fleur: 'Au potager', legume: 'Au potager' };

/** @param {object} o  etat(), scene(), saison(), fenetre(), fermer(), dire(), sauver(), majHud(), crediter(), feter(), aller(jeu), batir(type), poser(type), icone(res, taille) */
export function creerMusee(o) {
  const E = () => o.etat();
  const ouvert = () => (trouver(E(), 'musee')?.c.niveau || 0) > 0;
  /** Des cadeaux attendent au musée. */
  const cadeaux = () => (ouvert() ? aRecevoir(E(), tableauxFinis().length).length : 0);

  async function ouvrir(depart = null) {
    const fond = $('#ile-fenetre', o.scene()), finis = tableauxFinis(), adresses = [], construit = ouvert();
    const salles = construit ? ['tableau', 'poisson', 'papillon', 'jardin'] : ['poisson', 'papillon', 'jardin'];
    let salle = salles.includes(depart) ? depart : salles[0], fiche = null, suite = null, catalogue = [];
    try { catalogue = (await chargerCatalogue()).images; } catch { /* la galerie montrera un mot */ }
    if (!o.scene()) return;
    const tableau = (id) => catalogue.find((t) => t.id === id);
    const finMusique = entrerDans('musee'); // sa musique, le temps de la visite

    const cadre = (id) => {
      const sp = ESPECES[id], vu = connu(E(), id), n = E().nature.vus[id];
      return `<button class="piece-musee ${vu ? '' : 'a-trouver'} ${E().nature.neufs[id] ? 'neuve' : ''}" data-fiche="${id}"><span class="${vu ? '' : 'inconnu'}">${image(id, 52)}</span><b>${vu ? sp.nom : '?'}</b>${vu && page(E(), id)?.max ? `<small>${enCm(page(E(), id).max)}</small>` : vu && n > 1 ? `<small>× ${n}</small>` : !vu && deSaison(id, o.saison()) ? '<small>en ce moment</small>' : ''}</button>`;
    };
    const cadreTableau = (f) => { const t = tableau(f.id); return t ? `<button class="piece-musee toile" data-toile="${t.id}"><span class="cadre-dore"><img src="${t.vignette}" alt=""></span><b>${t.titre}</b><small>${t.artiste}</small></button>` : ''; };
    const merci = () => {
      const tous = REMERCIEMENTS.filter((r) => r.collection === salle), recus = tous.filter((r) => E().nature.offerts[r.id]).length;
      const debut = Math.min(2 * Math.floor(recus / 2), tous.length - 2), cadeaux2 = tous.slice(debut, debut + 2); // deux cadeaux à la fois : les suivants arrivent ensuite
      const total = cadeaux2[1].n, vus = compteDe(E(), salle, finis.length), prets = construit ? aRecevoir(E(), finis.length).map((r) => r.id) : [];
      const etapes = cadeaux2.map((r) => {
        const image = r.decor ? sprite(S.decor[r.decor], 40) : `<span class="prix">${o.icone('pieces', 28)}<b>${r.pieces}</b></span>`, recu = E().nature.offerts[r.id];
        return `<li class="${recu ? 'ok' : prets.includes(r.id) ? 'pret' : ''}">${image}${recu ? `<b>${ICONE.coche}</b>` : prets.includes(r.id) ? `<button class="petit-bouton vert" data-recevoir="${r.id}">Recevoir</button>` : `<b>${vus}/${r.n}</b>`}</li>`;
      }).join('');
      return `<div class="musee-haut"><div><b>${TITRES[salle]}</b><span class="but-jauge"><i style="width:${Math.round(Math.min(1, vus / total) * 100)}%"></i></span></div><ul class="musee-cadeaux">${etapes}</ul></div>`;
    };
    const vide = '<p class="petit">Pas encore de tableau. Terminez un Puzzle : il viendra s’accrocher ici, dans un beau cadre doré.</p><p><button class="petit-bouton vert" data-aller="puzzle">Faire un puzzle</button></p>';
    const ficheHtml = () => {
      if (!fiche) return '';
      if (fiche.toile) { const t = tableau(fiche.toile); return `<div class="musee-fiche toile" data-fermer-fiche><div><span class="cadre-dore"><img src="${fiche.url || t.vignette}" alt=""></span><p><b>${t.titre}</b><br>${t.artiste}, ${t.date}</p><button class="petit-bouton bleu" data-fermer-fiche>Fermer</button></div></div>`; }
      const sp = ESPECES[fiche.id], vu = connu(E(), fiche.id), lieu = sp.genre === 'poisson' ? OU.poisson[sp.lieu] : OU[sp.genre], p = sp.genre === 'poisson' && page(E(), fiche.id);
      return `<div class="musee-fiche" data-fermer-fiche><div><span class="${vu ? '' : 'inconnu'}">${image(fiche.id, 96)}</span><p><b>${vu ? sp.nom : 'À découvrir'}</b>${sp.rare > 1 ? ` <em>${RARETES[sp.rare].nom.toLowerCase()}</em>` : ''}<br>${vu ? sp.mot : 'Qui cela peut-il bien être ?'}</p><p class="petit">${lieu}, ${sp.saisons.length === 4 ? 'toute l’année' : sp.saisons.map(nomSaison).join(' et ')}.${p?.max ? ` Le plus grand : ${enCm(p.max)}. Coloris : ${robesVues(E(), fiche.id)} sur ${COLORIS.length}.` : ''}</p><p>${sp.genre === 'poisson' ? '<button class="petit-bouton vert" data-livre>Dans mon livre</button> ' : ''}<button class="petit-bouton bleu" data-fermer-fiche>Fermer</button></p></div></div>`;
    };
    const dessiner = (garder = false) => {
      const c = $('.panneau-corps', fond);
      if (!c) return;
      const y = garder ? $('.salle', c)?.scrollTop || 0 : 0;
      c.innerHTML = typo(`<div class="onglets" role="tablist">${salles.map((id) => { const n = id === 'tableau' ? 0 : aRegarder(E(), id); return `<button role="tab" data-salle="${id}" aria-selected="${id === salle}">${ONGLETS[id]}${n && id !== salle ? `<i class="compte">${n}</i>` : ''}</button>`; }).join('')}</div>
        <div class="musee-salle">${merci()}<div class="salle s-${salle}">${salle === 'tableau' ? (finis.length ? finis.map(cadreTableau).join('') : vide) : especesDe(salle).map(cadre).join('')}</div>
        ${construit ? '' : '<p class="petit musee-note">Construisez le Musée pour y exposer vos trouvailles et vos tableaux du Puzzle, et recevoir ses cadeaux. <button class="petit-bouton vert" data-batir>Voir le Musée</button></p>'}</div>${ficheHtml()}`);
      const mur = $('.salle', c), neuf = garder ? null : $('.piece-musee.neuve', mur);
      mur.scrollTop = neuf ? neuf.offsetTop - mur.offsetTop - 8 : y; // la nouveauté d'abord, sans avoir à la chercher
      if (salle === 'tableau') nettes();
    };
    /** Les images nettes sont gardées sur le téléphone : on les met à la place des vignettes. */
    const nettes = () => quandVisible($$('[data-toile]', fond), async (b) => {
      const blob = await imageGardee(b.dataset.toile);
      if (!blob || !b.isConnected) return;
      const url = URL.createObjectURL(blob);
      adresses.push(url);
      b.dataset.url = url;
      $('img', b).src = url;
    });
    const vues = () => { for (const id of salle === 'tableau' ? [] : especesDe(salle)) delete E().nature.neufs[id]; }; // regardées : plus de pastille la prochaine fois
    const surClic = (ev) => {
      const q = (s) => ev.target.closest(s);
      const s = q('[data-salle]'), f = q('[data-fiche]'), t = q('[data-toile]'), r = q('[data-recevoir]');
      if (q('[data-livre]')) { const id = fiche.id; suite = async () => { await o.livre(id); return ouvrir('poisson'); }; return o.fermer(); }
      if (q('[data-fermer-fiche]')) { fiche = null; $('.musee-fiche', fond)?.remove(); return; }
      if (s) { vues(); salle = s.dataset.salle; fiche = null; return dessiner(); }
      if (f || t) { fiche = t ? { toile: t.dataset.toile, url: t.dataset.url } : { id: f.dataset.fiche }; $('.panneau-corps', fond).insertAdjacentHTML('beforeend', typo(ficheHtml())); return; }
      if (r) {
        const cadeau = recevoir(E(), r.dataset.recevoir, finis.length);
        if (!cadeau) return;
        if (cadeau.pieces) o.crediter({ pieces: cadeau.pieces });
        o.sauver(); o.majHud(); o.feter();
        if (cadeau.decor) { suite = async () => { if ((await o.fenetre({ classe: 'nouveau', titre: 'Le musée vous remercie !', corps: `<div class="rayons" aria-hidden="true"></div><div class="nouveau-image">${sprite(S.decor[cadeau.decor], 112)}</div><p class="nouveau-nom">${DECORS[cadeau.decor].nom}</p><p>${DECORS[cadeau.decor].desc}. Cette décoration est unique, comme votre collection !</p>`, boutons: [{ id: 'non', texte: 'Plus tard' }, { id: 'ok', texte: 'La poser', classe: 'vert' }] })) === 'ok') return o.poser(cadeau.decor); }; return o.fermer(); }
        o.dire(`Le musée vous remercie : <b>${pluriel(cadeau.pieces, 'pièce')}</b> de puzzle !`);
        return dessiner(true);
      }
      if (q('[data-batir]')) { suite = () => o.batir('musee'); return o.fermer(); }
      const a = q('[data-aller]');
      if (a) { suite = () => o.aller(a.dataset.aller); return o.fermer(); }
    };
    fond.addEventListener('click', surClic);
    const p = o.fenetre({ titre: construit ? 'Le musée' : 'Mes collections', large: true, classe: 'boutique musee', corps: '' });
    dessiner();
    await p;
    finMusique();
    vues();
    o.sauver();
    fond.removeEventListener('click', surClic);
    adresses.forEach((u) => URL.revokeObjectURL(u));
    o.majHud();
    return suite?.();
  }
  return { ouvrir, cadeaux };
}
