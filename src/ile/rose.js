// Rose, la voisine qui guide : son portrait animé, son carnet (les demandes du chapitre en cours), l'aide,
// la fête à la fin de chaque chapitre. Elle ne connaît l'écran que par les outils que index.js lui donne.
import { $, pluriel } from '../core/outils.js';
import { BATIMENTS, DECORS, TEINTES, ILES, NOMS_RESSOURCES, ilesOuvertes, cle, coord, estTerre, terrainDe, voisinsDe, verrouNiveau, dejaConstruit, peutPayer, rayonDe } from './regles.js';
import { NB_CHAPITRES, JEUX_CAMPAGNE, buts, pret, finie, chapitreActuel, terminerChapitre, donner, changerJeu } from './campagne.js';
import { ERES, DECOUVERTE_DE, DECOUVERTES, connait } from './science.js';
import { imageType } from './peintre.js';
import { ICONE } from './icones.js';
import { S, sprite } from '../core/tuiles.js';

export const HUMEURS = { calme: 0, parle: 1, cligne: 2, rit: 3, montre: 4, etonnee: 5 };
/** Son portrait ; il s'anime tout seul en CSS (elle cligne des yeux, elle parle). */
export const portrait = (humeur = 'calme', taille = 64, parle = false) => `<span class="rose ${parle ? 'parle' : ''}" style="--rt:${taille}px;--rh:${HUMEURS[humeur]}" aria-hidden="true"></span>`;

/** Les questions fréquentes : courtes, et toujours avec le geste à faire. */
const AIDE = [
  ['Comment gagner des étoiles ?', 'En jouant ! Chaque partie en rapporte, même perdue. L’Aventure et les missions du jour en donnent davantage. Touchez « Jouer ».', 'jouer'],
  ['Je n’ai plus de bois, de pierre ou de blé', 'Une bulle apparaît au-dessus d’un bâtiment quand sa réserve est pleine. Sans attendre, touchez-le, puis « Ramasser ». Abattre une forêt ou casser des rochers en donne aussi. Et les bateaux échangent ce que vous avez en trop, même contre des étoiles.', 'troc', 'Voir le troc'],
  ['Ma carrière ne donne pas de pierre', 'Il lui faut des rochers à deux cases au plus. S’il n’y en a plus, touchez une case d’herbe à côté, puis « Rochers » : on vous en apporte.', null],
  ['C’est long, un chantier…', 'Chaque partie gagnée fait avancer vos chantiers de 30 minutes. Vous pouvez aussi toucher le bâtiment puis « Finir », contre quelques étoiles.', 'jouer'],
  ['À quoi sert le savoir ?', 'Chaque partie jouée en donne. Dans la Maison des savants, il devient des découvertes : de nouveaux bâtiments, des récoltes plus rapides… Quand tout est découvert, la ville change d’ère !', 'recherche', 'Voir les découvertes'],
  ['Comment relier les chemins ?', 'Posez-les côte à côte : ils se joignent tout seuls, comme les pavés, les haies et les étangs. Une barrière, une haie ou un muret posé sur un chemin en suit les bords. Vous pouvez aussi bâtir sur un chemin : il reste dessous, et reparaît si vous déplacez le bâtiment.', 'chemins', 'Voir les chemins'],
  ['Comment avoir plus de beauté ?', 'Chaque bâtiment aime certains voisins : touchez-le puis « Infos » pour savoir lesquels. Quand vous posez, le nombre sur la case est la beauté gagnée.', null],
  ['Comment tourner un banc ?', 'Touchez-le, puis « Tourner » : il se montre de face, de côté ou de dos. « Décaler » le pousse un peu vers un bord de sa case. Beaucoup de décorations le peuvent aussi. Sur un sapin décoré ou un bonhomme de neige, « Changer » montre d’autres modèles.', null],
  ['Comment revenir en arrière ?', 'Aucun souci : touchez le bâtiment, puis « Déplacer » (c’est gratuit) ou « Retirer » (tout vous est rendu).', null],
  ['Où trouver des pièces de puzzle ?', 'L’Atelier du puzzle en fabrique, même quand l’appli est fermée. L’Aventure, les voisins et le musée en offrent. Et la boutique en vend contre des étoiles, chaque jour.', 'pieces', 'La boutique'],
  ['À quoi servent les maisons de jeux ?', 'Chacun de vos jeux a la sienne : vous les bâtirez au fil du carnet. Gagnez des parties de ce jeu pour l’agrandir : elle vous donnera des étoiles, et le village vivra davantage.', 'maisons', 'Voir les maisons'],
  ['Un jeu ne me plaît pas', 'Dans le carnet, touchez « Un autre jeu » à côté de la demande : vous choisissez celui que vous préférez.', 'carnet', 'Ouvrir le carnet'],
  ['Et si je ne joue pas pendant des semaines ?', 'Rien ne se perd et rien ne s’abîme. L’île vous attend, et les réserves se remplissent toutes seules.', null],
  ['Que faire quand je n’ai pas envie de jouer ?', 'Touchez mon portrait, puis « Ma journée ». Deux voisins vous y demandent un petit service, et vous pouvez pêcher, jardiner ou chercher les papillons du jour.', 'journee', 'Ma journée'],
  ['Comment pêcher un gros poisson ?', 'Quand le bouchon plonge, touchez le plus vite possible : plus vous êtes rapide, plus il peut être gros. Puis tirez quand le trait passe dans le vert. S’il se décroche, votre appât n’est pas perdu ! Vos records sont dans le livre de pêche.', 'pecher', 'Aller pêcher'],
  ['Où trouver de nouvelles décorations ?', 'À chaque niveau de l’île, une nouvelle décoration se débloque : il y en a trente-huit ! Plus l’île est belle, plus vite elle grandit.', 'decors', 'Les voir'],
  ['À quoi sert le musée ?', 'Il expose vos poissons, vos papillons, les plantes de votre potager et les tableaux finis dans le Puzzle. Quand une salle se remplit, il vous offre un cadeau.', 'musee', 'Mes collections'],
  ['Un jour de l’Aventure est trop difficile', 'Demandez des indices, ils sont faits pour ça. Et si ce jour résiste vraiment, touchez-le sur la route : on peut le passer contre beaucoup d’étoiles, et revenir le gagner plus tard.', null],
  ['Il n’y a plus de place', 'Touchez « Construire », puis « L’île » et « Agrandir l’île » : chaque île peut grandir autant que vous voulez. On peut aussi abattre une forêt, combler un étang, ou retirer une décoration : son prix vous est rendu.', 'agrandir', 'Agrandir l’île'],
];

/**
 * @param {object} o  les outils de l'écran : etat(), scene(), fenetre(), dire(), guider(texte, cible, ms, humeur),
 *   boutique(cible), agrandir(), troc(), jouer(), aller(adresse), boutiquePieces(), choisir(n, k), sauver(), majHud(), gagnerEtoiles(n),
 *   imageHtml(img, taille), recherche(), texteVerrou(v), trouver(type), confettis(), decollage(), feter(), regarderPhare(), devoiler(n)
 */
export function creerRose(o) {
  const E = () => o.etat();

  function ligneBut(b) {
    const boutons = [];
    if (!b.ok) {
      if (b.t === 'livrer') boutons.push(`<button class="petit-bouton vert" data-but="${b.i}" data-faire="donner" ${E().ressources[b.res] > 0 ? '' : 'disabled'}>Donner</button>`);
      else if (['gagner', 'parties', 'aventure', 'puzzles', 'missions'].includes(b.t)) boutons.push(`<button class="petit-bouton jaune" data-but="${b.i}" data-faire="montrer">${b.t === 'missions' ? 'Voir' : 'Jouer'}</button>`);
      else if (b.t !== 'jours') boutons.push(`<button class="petit-bouton bleu" data-but="${b.i}" data-faire="montrer">Montrer</button>`);
      if (b.t === 'gagner') boutons.push(`<button class="lien" data-but="${b.i}" data-faire="changer">Un autre jeu</button>`);
    }
    return `<li class="${b.ok ? 'ok' : ''}"><span class="but-coche">${b.ok ? ICONE.coche : ''}</span>
      <span class="but-texte"><b>${b.texte}</b>${b.n > 1 && !b.ok ? `<span class="but-jauge"><i style="width:${Math.round((b.fait / b.n) * 100)}%"></i></span><small>${b.fait} sur ${b.n}</small>` : ''}</span>
      <span class="but-boutons">${boutons.join('')}</span></li>`;
  }

  /** Le carnet : le chapitre en cours, ses demandes, et de quoi les faire. */
  async function carnet() {
    const e = E(), ch = chapitreActuel(e);
    if (!ch) return carnetFini();
    const n = e.campagne.chapitre;
    const pas = Array.from({ length: NB_CHAPITRES }, (_, i) => `<i class="${i + 1 < n ? 'fait' : i + 1 === n ? 'la' : ''}"></i>`).join('');
    const fond = $('#ile-fenetre', o.scene());
    let suite = null;
    const surClic = (ev) => {
      const b = ev.target.closest('[data-faire]');
      if (!b || b.disabled) return;
      suite = { faire: b.dataset.faire, but: buts(e)[Number(b.dataset.but)] };
      o.fermer();
    };
    fond.addEventListener('click', surClic);
    const complet = pret(e);
    const r = await o.fenetre({
      titre: `Chapitre ${n} · ${ch.titre}`, large: true, classe: 'carnet',
      corps: `<div class="carnet-pages"><div class="carnet-gauche">${portrait(complet ? 'rit' : 'calme', 112, true)}<p class="bulle-rose">${complet ? 'Vous avez tout fait ! On tourne la page ensemble ?' : ch.recit}</p></div>
        <div><ul class="buts">${buts(e).sort((a, b) => a.ok - b.ok || a.i - b.i).map(ligneBut).join('')}</ul></div></div>
        <div class="frise" role="img" aria-label="Chapitre ${n} sur ${NB_CHAPITRES}">${pas}</div>`,
      boutons: complet ? [{ id: 'finir', texte: `Terminer le chapitre · +${ch.etoiles} ★`, classe: 'vert' }]
        : [{ id: 'aide', texte: 'J’ai une question', classe: 'orange' }, { id: 'ok', texte: 'Fermer', classe: 'bleu' }],
    });
    fond.removeEventListener('click', surClic);
    if (r === 'finir') return feterChapitre();
    if (r === 'aide') return aide();
    if (!suite) return;
    if (suite.faire === 'changer') return choisirJeu(suite.but);
    if (suite.faire === 'donner') return donnerPour(suite.but);
    return montrer(suite.but);
  }

  async function carnetFini() {
    const r = await o.fenetre({
      titre: 'L’archipel des étoiles', large: 'moyen', classe: 'carnet',
      corps: `<div class="carnet-pages"><div class="carnet-gauche">${portrait('rit', 112, true)}</div><p class="bulle-rose">Du premier rondin jusqu’aux étoiles : vous avez terminé toute l’histoire ! L’archipel est à vous : agrandissez, embellissez, changez les saisons et les couleurs… Je reste votre voisine, bien sûr.</p></div>`,
      boutons: [{ id: 'aide', texte: 'J’ai une question', classe: 'orange' }, { id: 'ok', texte: 'Fermer', classe: 'bleu' }],
    });
    if (r === 'aide') return aide();
  }

  async function choisirJeu(b) {
    const pris = buts(E()).filter((x) => x.t === 'gagner' && x.i !== b.i).map((x) => x.jeu);
    const r = await o.fenetre({
      titre: 'Quel jeu préférez-vous ?',
      corps: `<p>Rose demande de gagner ${pluriel(b.n, 'partie')}. À vous de choisir le jeu :</p>`,
      boutons: Object.entries(JEUX_CAMPAGNE).filter(([id]) => !pris.includes(id)).map(([id, nom]) => ({ id, texte: nom, classe: id === b.jeu ? 'vert' : 'gris' })),
    });
    if (r && changerJeu(E(), b.i, r)) { o.sauver(); o.majHud(); }
    return carnet();
  }

  function donnerPour(b) {
    const q = donner(E(), b.res);
    if (!q) return;
    o.sauver();
    o.majHud();
    if (!b.pour) o.regarderPhare();
    const reste = buts(E())[b.i];
    o.dire(`Vous donnez ${q} ${NOMS_RESSOURCES[b.res]} pour ${b.pour || 'le phare'}. ${reste.ok ? 'C’est tout ce qu’il fallait, merci !' : `Encore ${reste.n - reste.fait}.`}`);
    if (pret(E())) setTimeout(rappeler, 1800);
  }

  /** « Montrer » : on emmène la joueuse au bon endroit, avec le geste à faire. */
  async function montrer(b) {
    const e = E();
    const JEU = { parties: null, aventure: 'niveaux', puzzles: 'puzzle', missions: '' };
    if (b.t === 'gagner') return o.aller(b.jeu);
    if (b.t === 'parties') return o.jouer();
    if (b.t in JEU) return o.aller(JEU[b.t]);
    if (b.t === 'terre') return o.agrandir();
    if (b.t === 'eau') return montrerEau();
    if (b.t === 'ere' || b.t === 'decouvertes') return o.recherche();
    // il faut d'abord une découverte
    const id = DECOUVERTE_DE[b.type || b.types?.[0]];
    if (id && !connait(e, id) && !o.trouver(b.type)) { await o.recherche(DECOUVERTES[id].ere); return o.guider(`Il nous faut d’abord une découverte : « ${DECOUVERTES[id].nom} ».`, { genre: 'bouton', id: 'science' }, 9000, 'montre'); }
    if (b.t === 'batir' || b.t === 'jeux') {
      const convient = (c) => (b.t === 'jeux' ? BATIMENTS[c.type]?.jeu : c.type === b.type);
      const liste = [];
      for (let n = 0; n < ilesOuvertes(e); n++) for (const [k, c] of Object.entries(e.iles[n].cases)) if (convient(c)) liste.push({ n, k, c });
      const manquants = liste.length < b.n && !(b.type && BATIMENTS[b.type].unique && dejaConstruit(e, b.type));
      if (!manquants || (b.niveau > 1 && liste.length)) {
        const chantier = liste.find(({ c }) => c.chantier && c.niveau < b.niveau);
        const a = liste.filter(({ c }) => c.niveau > 0 && c.niveau < b.niveau && !c.chantier).sort((x, y) => Boolean(verrouNiveau(e, x.c.type, x.c.niveau + 1)) - Boolean(verrouNiveau(e, y.c.type, y.c.niveau + 1)) || y.c.niveau - x.c.niveau)[0];
        if (a) {
          o.choisir(a.n, a.k);
          const v = verrouNiveau(e, a.c.type, a.c.niveau + 1);
          return o.guider(v?.jeu ? `Pour l’agrandir, il faut gagner ${pluriel(v.victoires, 'partie')} de ${JEUX_CAMPAGNE[v.jeu]} (${v.faites} pour l’instant).` : v ? o.texteVerrou(v) : 'C’est celui-ci ! Touchez « Améliorer », en bas.', { genre: 'case', n: a.n, cle: a.k }, 9000, 'montre');
        }
        if (chantier) { o.choisir(chantier.n, chantier.k); return o.guider('Il est en travaux. Une partie gagnée le ferait avancer de 30 minutes !', { genre: 'case', n: chantier.n, cle: chantier.k }, 8000); }
      }
      return o.boutique({ onglet: 'batiments', montrer: b.type });
    }
    if (b.t === 'habitants') return o.boutique({ onglet: 'batiments', montrer: 'maison' });
    if (b.type || b.types) return o.boutique({ onglet: rayonDe(b.type || b.types[0]), montrer: b.type || b.types[0] });
    o.guider('Améliorez vos bâtiments, et posez des décorations à côté de ce qu’elles aiment : le nombre sur la case est la beauté gagnée.', { genre: 'bouton', id: 'construire' }, 10000);
  }
  function montrerEau() {
    const e = E(), libre = (ile, x, y) => estTerre(ile, x, y) && terrainDe(ile, x, y) === 'herbe' && !ile.cases[cle(x, y)] && !ile.travaux[cle(x, y)];
    let cible = null;
    for (let n = 0; n < ilesOuvertes(e) && !cible; n++) {
      const ile = e.iles[n];
      for (const k of Object.keys(ile.terrain)) if (ile.terrain[k] === 'etang') { const v = voisinsDe(...coord(k)).find(([x, y]) => libre(ile, x, y)); if (v) { cible = { n, k: cle(...v) }; break; } }
    }
    for (let n = 0; n < ilesOuvertes(e) && !cible; n++) { const k = Object.keys(e.iles[n].terre).find((q) => libre(e.iles[n], ...coord(q))); if (k) cible = { n, k }; }
    if (!cible) return o.guider('Il faudrait un peu de place : agrandissez l’île, ou abattez une forêt à côté de l’étang.', { genre: 'bouton', id: 'construire' });
    o.choisir(cible.n, cible.k);
    o.guider('Touchez « Creuser » : cette case deviendra de l’eau et rejoindra les étangs voisins.', { genre: 'case', n: cible.n, cle: cible.k }, 9000, 'montre');
  }

  async function aide() {
    const fond = $('#ile-fenetre', o.scene());
    let suite = null;
    const surClic = (ev) => { const b = ev.target.closest('[data-suite]'); if (b) { suite = b.dataset.suite; o.fermer(); } };
    fond.addEventListener('click', surClic);
    await o.fenetre({
      titre: 'Que voulez-vous savoir ?', large: 'moyen', classe: 'aide',
      corps: AIDE.map(([q, r, s, nom]) => `<details><summary>${q}</summary><div>${portrait('calme', 52)}<p>${r}</p>${s ? `<button class="petit-bouton vert" data-suite="${s}">${nom || 'Jouer'}</button>` : ''}</div></details>`).join(''),
      boutons: [{ id: 'ok', texte: 'Fermer', classe: 'bleu' }],
    });
    fond.removeEventListener('click', surClic);
    if (suite === 'jouer') return o.jouer();
    if (suite === 'troc') return o.troc();
    if (suite === 'recherche') return o.recherche();
    if (suite === 'agrandir') return o.agrandir();
    if (suite === 'carnet') return carnet();
    if (suite === 'journee') return o.journee();
    if (suite === 'pecher') return o.pecher();
    if (suite === 'musee') return o.musee();
    if (suite === 'pieces') return o.boutiquePieces();
    if (suite === 'maisons') return o.boutique({ onglet: 'batiments', montrer: Object.keys(BATIMENTS).find((t) => BATIMENTS[t].jeu && !dejaConstruit(E(), t)) || 'salon' });
    if (suite === 'chemins') return o.boutique({ onglet: 'chemins', montrer: 'chemin' });
    if (suite === 'decors') return o.boutique({ onglet: 'decors' });
  }

  function nouveautesHtml(x) {
    const cartes = [
      ...x.batiments.map((t) => [o.imageHtml(imageType(t), 58), BATIMENTS[t].nom]),
      ...x.decors.map((t) => [o.imageHtml(imageType(t), 58), DECORS[t].nom]),
      ...x.teintes.map((t) => [`<span class="pot" style="--teinte:${TEINTES[t].couleur}"></span>`, `Toits : ${TEINTES[t].nom.toLowerCase()}`]),
      ...(x.niveau ? [[o.imageHtml(imageType('maison', x.niveau), 58), `Plans du niveau ${x.niveau}`]] : []),
      ...(x.ile > 0 ? [[`<span class="grand-ic">${ICONE.agrandir}</span>`, ILES[x.ile].nom]] : []),
      ...(x.ere > 0 ? [[o.imageHtml(imageType('academie', x.ere), 58), `${ERES[x.ere].titre} est à portée`]] : []),
    ];
    return cartes.length ? `<p class="fiche-sous">Du nouveau pour l’archipel :</p><ul class="nouveautes">${cartes.map(([im, nom]) => `<li>${im}<b>${nom}</b></li>`).join('')}</ul>` : '';
  }

  /** Un chapitre se termine : on regarde le phare grandir, Rose raconte, les cadeaux tombent, puis la suite s'annonce. */
  async function feterChapitre() {
    const r = terminerChapitre(E());
    if (!r) return;
    o.gagnerEtoiles(r.etoiles);
    o.sauver();
    let attente = 2600;
    if (r.derniere && o.decollage()) attente = 7600; // la fusée s'en va !
    else if (r.phare) { o.feter(); o.regarderPhare(); } else { o.confettis(); attente = 900; }
    await new Promise((ok) => setTimeout(ok, attente));
    if (!o.scene()) return;
    await o.fenetre({
      titre: r.derniere ? 'Vers les étoiles !' : r.fete || `Chapitre ${r.numero} terminé !`, large: 'moyen', classe: 'nouveau carnet',
      corps: `<div class="rayons" aria-hidden="true"></div><div class="carnet-pages"><div class="carnet-gauche">${portrait('rit', 112, true)}<p class="cadeau"><b>+${r.etoiles}</b> ${sprite(S.etoile, 40)}</p></div>
        <div><p class="bulle-rose">${r.fin}</p>${nouveautesHtml(r.nouveautes)}</div></div>`,
      boutons: [{ id: 'ok', texte: r.derniere ? 'Merci Rose !' : 'La suite', classe: 'vert' }],
    });
    o.majHud();
    if (r.nouveautes.ile > 0 && !r.derniere) await o.devoiler(r.nouveautes.ile);
    else if (r.phare) o.revenirIle(); // retour au village, qu'on ne reste pas devant le rocher
    if (!r.derniere) await carnet();
  }

  /** Rose a-t-elle quelque chose à dire ? Le bon mot au bon moment (retour sur l'île, chapitre prêt…). */
  function rappeler() {
    if (pret(E())) o.guider('Vous avez fait tout ce que je demandais ! La suite est dans mon carnet.', { genre: 'bouton', id: 'carnet' }, 12000, 'rit');
  }

  /** Le premier chapitre se joue pas à pas : la prochaine chose à faire, et où toucher. */
  function etape() {
    const e = E();
    if (e.campagne.chapitre !== 1) return null;
    const b = buts(e).find((x) => !x.ok);
    if (!b) return { texte: 'Tout est fait ! Ouvrez mon carnet pour terminer le chapitre.', cible: { genre: 'bouton', id: 'carnet' }, humeur: 'rit' };
    const chantier = b.type && Object.values(e.iles[0].cases).some((c) => c.type === b.type && c.chantier);
    if (chantier) {
      const suivant = buts(e).find((x) => !x.ok && x !== b && !(x.type && Object.values(e.iles[0].cases).some((c) => c.type === x.type && c.chantier)));
      if (!suivant) return { texte: 'Les bâtisseurs travaillent. C’est bientôt fini !', cible: null };
      return pas(suivant);
    }
    return pas(b);
  }
  function pas(b) {
    const TEXTES = {
      hameau: 'Commençons par une cabane de bûcheron, près des arbres. Touchez « Construire ».',
      maison: 'Une maison, maintenant ! Touchez « Construire », puis « Maison ».',
      chemin: 'Et si on traçait un petit chemin ? Il est dans « Construire », « Chemins ».',
    };
    const cout = b.type ? (BATIMENTS[b.type]?.cout[0] || DECORS[b.type].cout) : null;
    if (cout && !peutPayer(E(), o.etoiles(), cout)) {
      if ((cout.etoiles || 0) > o.etoiles()) return { texte: 'Il nous manque des étoiles. Une petite partie, et nous continuons !', cible: { genre: 'bouton', id: 'jouer' } };
      const ile = E().iles[0], k = Object.keys(ile.terrain).find((q) => ['buisson', 'foret'].includes(ile.terrain[q]) && !ile.cases[q] && !ile.travaux[q]);
      if (k) return { texte: `Il nous faut un peu de bois : touchez ${ile.terrain[k] === 'buisson' ? 'ce buisson, puis « Débroussailler »' : 'ces arbres, puis « Abattre »'}.`, cible: { genre: 'case', n: 0, cle: k }, humeur: 'montre' };
    }
    if (b.t === 'parties') return { texte: 'Jouons une partie ! C’est en jouant qu’on gagne des étoiles pour bâtir.', cible: { genre: 'bouton', id: 'jouer' } };
    return { texte: TEXTES[b.type || b.types?.[0]] || b.texte, type: b.type || b.types?.[0], cible: { genre: 'bouton', id: 'construire' }, humeur: 'montre' };
  }

  return { carnet, aide, montrer, feterChapitre, rappeler, etape, resume: () => { const l = buts(E()); return finie(E()) ? null : { chapitre: E().campagne.chapitre, faits: l.filter((b) => b.ok).length, total: l.length, pret: pret(E()) }; } };
}
