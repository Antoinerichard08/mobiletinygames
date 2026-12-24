// Les fêtes à l'écran : le mot de Rose le premier jour, le petit bouton du haut, la fenêtre avec les cadeaux et le calendrier.
// Comme rose.js, il ne connaît l'écran que par les outils que index.js lui donne.
import { $, pluriel } from '../core/outils.js';
import { modeDev } from '../core/config.js';
import { S, sprite } from '../core/tuiles.js';
import { DECORS, cadeauxEnReserve } from './regles.js';
import { fetesDe, avancement, grandeFete, calendrier, cadeauxGagnes, essayerFete } from './fetes.js';
import { portrait } from './rose.js';
import { ICONE } from './icones.js';

const JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
/** « 1er mai », « 14 juillet ». */
const leJour = (d) => JOUR.format(d).replace(/^1 /, '1er ');
const periode = (f) => (f.debut.getMonth() === f.fin.getMonth() ? `Du ${f.debut.getDate() === 1 ? '1er' : f.debut.getDate()} au ${leJour(f.fin)}` : `Du ${leJour(f.debut)} au ${leJour(f.fin)}`);

/** La phrase d'une fête en cours, pour l'accueil et l'île. */
export function phraseFete(e, fete) {
  const { prochain } = avancement(e, fete);
  if (!prochain) return 'Vous avez gagné tous les cadeaux !';
  return `Encore ${pluriel(prochain.reste, 'partie')} pour gagner : ${DECORS[prochain.type].nom}`;
}

/** @param {object} o  etat(), scene(), fenetre(), fermer(), guider(texte, cible, ms, humeur), preparerBoutique(type), poser(type), jouer(), sauver(), majHud(), confettis() */
export function creerCalendrier(o) {
  const E = () => o.etat();
  const toutes = () => fetesDe(E(), new Date()), enCours = () => toutes()[0] || null; // le Nouvel An tombe au milieu de Noël : on joue pour les deux
  const cadeau = (type, taille) => sprite(S.decor[type], taille);

  /** Le premier jour, Rose explique. true si elle a quelque chose à dire. */
  const vue = (f) => (grandeFete(f) ? f.decors.length : 1); // de nouveaux cadeaux en cours de fête : elle le redit
  const nouvelle = () => toutes().find((f) => (E().fetes.vues[f.cle] || 0) < vue(f));
  const aSaluer = () => Boolean(nouvelle());
  async function saluer() {
    const f = nouvelle();
    if (!f) return;
    E().fetes.vues[f.cle] = vue(f);
    o.sauver();
    o.confettis();
    const r = await o.fenetre({
      titre: f.salut, large: 'moyen', classe: 'carnet',
      corps: `<div class="carnet-pages mot-fete"><div class="carnet-gauche">${portrait('rit', 96, true)}</div><div><p class="bulle-rose">${f.mot}</p><div class="fete-cadeaux${grandeFete(f) ? ' grande' : ''}">${f.decors.map((t) => (grandeFete(f) ? cadeau(t, 48) : `<span>${cadeau(t, 56)}<b>${DECORS[t].nom}</b></span>`)).join('')}</div></div></div>`,
      boutons: [{ id: 'voir', texte: 'Voir le calendrier', classe: 'orange' }, { id: 'jouer', texte: 'Jouer !', classe: 'vert' }],
    });
    if (r === 'voir') return ouvrir();
    if (r === 'jouer') return o.jouer();
  }

  /** De nouveaux cadeaux attendent d'être posés : Rose le dit, une fois. */
  function annoncerCadeau() {
    const e = E();
    if (e.fetes.recus <= e.fetes.dit) return false;
    e.fetes.dit = e.fetes.recus;
    o.sauver();
    const jolis = toutes().flatMap((f) => f.decors), type = Object.keys(e.fetes.stock).filter((t) => cadeauxEnReserve(e, t) && (!jolis.length || jolis.includes(t))).pop();
    if (!type) return false;
    o.preparerBoutique(type);
    o.guider(`Vous avez gagné un cadeau : <b>${DECORS[type].nom}</b> ! Touchez « Construire » pour le poser où vous voulez.`, { genre: 'bouton', id: 'construire' }, 12000, 'rit');
    return true;
  }

  function corps() {
    const e = E(), f = enCours();
    const haut = toutes().map((f) => {
      const a = avancement(e, f), part = a.prochain ? (a.parties - a.prochain.de) / (a.prochain.vers - a.prochain.de) : 1;
      const pas = a.cadeaux.map(({ type: t, parties: n }, i) => `<li class="${i < a.gagnes ? 'ok' : i === a.gagnes ? 'la' : ''}">${cadeau(t, 52)}<b>${i < a.gagnes ? ICONE.coche : pluriel(n, 'partie')}</b></li>`).join('');
      return `<div class="fete-jour"><p><b>${f.salut}</b> ${f.essai ? '(essai)' : `Jusqu’au ${leJour(f.fin)}.`}</p><ol class="fete-pas${a.cadeaux.length > 4 ? ' grande' : ''}">${pas}</ol>
        <span class="but-jauge"><i style="width:${Math.round(part * 100)}%"></i></span><p>${phraseFete(e, f)}.</p></div>`;
    }).join('');
    const aPoser = Object.keys(DECORS).filter((t) => DECORS[t].fete && cadeauxEnReserve(e, t));
    const reserve = aPoser.length ? `<div class="fete-reserve"><b>À poser sur l’île</b><div>${aPoser.map((t) => `<button data-poser="${t}">${cadeau(t, 52)}<span>${DECORS[t].nom}${cadeauxEnReserve(e, t) > 1 ? ` × ${cadeauxEnReserve(e, t)}` : ''}</span></button>`).join('')}</div></div>` : '';
    const annee = calendrier(new Date()).map((x) => {
      const n = cadeauxGagnes(e, x.id);
      return `<li class="${!f?.essai && toutes().some((y) => y.id === x.id) ? 'la' : ''}"><span class="fete-images">${x.decors.slice(0, 2).map((t) => cadeau(t, 40)).join('')}</span><span class="fete-nom"><b>${x.nom}</b><small>${periode(x)}</small></span>
        ${modeDev() ? `<button class="petit-bouton ${f?.essai && f.id === x.id ? 'gris' : 'violet'}" data-essai="${f?.essai && f.id === x.id ? '' : x.id}">${f?.essai && f.id === x.id ? 'Arrêter' : 'Essayer'}</button>` : n ? `<em>${pluriel(n, 'cadeau', 'cadeaux')}</em>` : ''}</li>`;
    }).join('');
    return `${haut}${reserve}<p class="fete-titre"><b>Le calendrier</b></p><p class="petit">Pendant chaque fête, vos parties font gagner des décorations qu’on ne trouve nulle part ailleurs.</p><ul class="fete-annee">${annee}</ul>`;
  }

  async function ouvrir() {
    const fond = $('#ile-fenetre', o.scene());
    let suite = null;
    const surClic = (ev) => {
      const p = ev.target.closest('[data-poser]'), t = ev.target.closest('[data-essai]');
      if (!p && !t) return;
      suite = p ? { poser: p.dataset.poser } : { essai: t.dataset.essai };
      o.fermer();
    };
    fond.addEventListener('click', surClic);
    const r = await o.fenetre({
      titre: 'Les fêtes de l’île', large: 'moyen', classe: 'fetes', corps: corps(),
      boutons: toutes().some((f) => avancement(E(), f).prochain) ? [{ id: 'non', texte: 'Fermer' }, { id: 'jouer', texte: 'Jouer !', classe: 'vert' }] : [{ id: 'non', texte: 'Fermer', classe: 'bleu' }],
    });
    fond.removeEventListener('click', surClic);
    if (r === 'jouer') return o.jouer();
    if (suite?.poser) return o.poser(suite.poser);
    if (suite) {
      essayerFete(E(), suite.essai);
      o.sauver();
      o.majHud();
      if (suite.essai) return saluer();
    }
  }

  return {
    enCours, toutes, aSaluer, saluer, annoncerCadeau, ouvrir,
    /** La fête du moment, pour le menu de Rose : l'image du prochain cadeau et où l'on en est ; rien hors des fêtes. */
    pastille() {
      const f = enCours();
      if (!f) return null;
      const a = avancement(E(), f);
      return { image: cadeau(a.prochain?.type || f.decors[0], 36), nom: f.nom, reste: a.prochain ? `Cadeau : ${a.parties}/${a.prochain.vers}` : 'Tout est gagné !' };
    },
  };
}
