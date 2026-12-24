// Écran « Mon île » : le cœur de l'appli. Un monde plein écran, à l'horizontale, qu'on parcourt du doigt.
// Interface légère : au repos, seulement l'accueil, le niveau, les étoiles, « Jouer », Rose et « Construire » ;
// « Jouer » en bas à gauche, « Construire » en bas à droite ; on touche un bâtiment pour voir ses actions,
// on pose les constructions directement sur l'île (un fantôme, puis ✓).
// Règles : regles.js · plan de l'archipel : plan.js · rendu : monde.js · vie : vie.js · gestes : gestes.js.
// Graphismes : « Tiny Islands » (Majadroid, CC0), le reste dessiné pour l'appli dans le même style.
import { coucher, recoucher, redresser, creerBoussole, quartEcran } from './orientation.js';
import { $, $$, chargerStyle, pluriel, typo } from '../core/outils.js';
import { lire, ecrire } from '../core/stockage.js';
import { solde, depenserEtoiles, ajouterEtoiles } from '../core/etoiles.js';
import { soldePieces, ajouterPieces } from '../core/pieces.js';
import { revenir } from '../core/navigation.js';
import { mouvementReduit } from '../core/mouvement.js';
import { lireAmbiance, reglerAmbiance, son } from '../core/ambiance.js';
import { definirFond } from '../core/fonds.js';
import { visiter, arreterVisite, visiteVue, noterVisite } from '../core/visite.js';
import { demanderBoutique } from '../progression/boutique.js';
import { T, S, tuile, sprite, bati, ilot, iconeRes } from '../core/tuiles.js';
import { modeDev } from '../core/config.js';
import { JEUX } from '../registre.js';
import {
  ILES, BATIMENTS, DECORS, AMENAGEMENTS, ORDRE_BATIMENTS, ORDRE_DECORS, CHEMINS, FAMILLES, seSuivent, rayonDe, RESSOURCES, NOMS_RESSOURCES,
  MINUTE, migrer, cle, coord, estTerre, estCote, terrainDe, construire, ameliorer, decorer, retirer, stock,
  plafond, periode, recoltePrete, recoltesPretes, ramasser, toutRamasser, peutAmenager, amenager, prixVente, vendre, acheterCase, coutCase, peutAcheter, actualiser, beauteTotale,
  ilesOuvertes, estDebloque, apercu, habitants, peutPayer, manque, niveauMax, pointsCase, ouvrirTout, batisseurs,
  batisseursLibres, chantiers, prixBatisseur, engagerBatisseur, prixFinir, finir, peutDeplacer, apercuDeplacement,
  deplacer, ramasserTresor, paliers, progressionIle, dureeChantier, voisinsDe, dejaConstruit, quantite,
  estCadeau, peutPoser, alleeEn, DECORS_NIVEAU, niveauIle, verrouNiveau, teindre, teinteOuverte, TEINTES, TEINTABLES, troquer, trocMax, tauxTroc, cadeauNiveau, cadeauxEnReserve, chapitre, toutEstOuvert, trouver, prixAcceleration, MODERNISABLES, BORDURES, alEssai,
} from './regles.js';
import { ERES, NB_ERES, DECOUVERTES, DECOUVERTE_DE, decouvertesDe, restantes, connait, ere, nbConnues, empechement, chercher, actualiserScience } from './science.js';
import { conseil } from './conseil.js';
import { JEUX_CAMPAGNE, etapePhare, chapitreActuel, pret as chapitrePret } from './campagne.js';
import { creerRose, portrait } from './rose.js';
import { creerCalendrier } from './calendrier.js';
import { creerJournee } from './journee.js';
import { creerActivites } from './activites.js';
import { creerLivre } from './livre.js';
import { creerMusee } from './musee.js';
import { jourCle, matin, attraper, pluieAuJardin, papillonsRestants } from './nature.js';
import { demanderServices } from './services.js';
import { tempsDe } from './meteo.js';
import { attentes, etiquettes } from './attentes.js';
import { feteDe, essayerFete } from './fetes.js';
import { SAISONS, saisonDe, saisonDuJour, nuit } from './saisons.js';
import { camera, versEcran, versMonde, borner, zoomAutour, zoomPourVoir, centrePourVoir, entre } from './camera.js';
import { rectIle, rectMonde, caseSous, ileProche, centreCase, surRocher, disposer, origine, ROCHER } from './plan.js';
import { creerRendu } from './monde.js';
import { peutTourner, peutDecaler, tourner, decaler, vueDe, VUES, MODELES } from './vues.js';
import { imageCase, imageType, morceaux, chargerPlanches, peindreSol, MARGE } from './peintre.js';
import { creerVie, FLEURIS } from './vie.js';
import { suivreGestes } from './gestes.js';
import { laisserArriver } from '../core/doigt.js';
import { ICONE } from './icones.js';

chargerStyle(new URL('./ile.css', import.meta.url));

const CLE = 'ile';
const OUTILS = { abattre: S.outils.hache, casser: S.outils.pioche, planter: S.pousse, creuser: S.outils.pelle, combler: S.outils.seau, debroussailler: S.outils.fourche, cailloux: S.outils.seau };
const NOMS_TERRAIN = { herbe: 'Herbe libre', foret: 'Forêt', montagne: 'Rochers', etang: 'Étang', eau: 'Mer', buisson: 'Buisson sauvage', caillou: 'Cailloux' };
/** De quoi bâtir tout de suite une cabane, une maison et un bout de chemin. */
const BIENVENUE = { etoiles: 8, bois: 10 };
const MARGES = { haut: 70, bas: 84, gauche: 8, droite: 8 }; // la place prise par l'interface autour du monde
// pour cadrer une île : l'interface peut déborder un peu sur la mer, mais pas sur la terre
const CADRE = { haut: 44, bas: 28, gauche: 120, droite: 160 };
const CADRE_AGRANDIR = { haut: 56, bas: 16, gauche: 24, droite: 170 };

let E = null;
let ressourcesReelles = null, savoirReel = 0; // mode développeur : les vraies valeurs, gardées à part (le 9999 n'est jamais enregistré)
let racine = null;
let scene = null;
let toile = null;
let rendu = null;
let vie = null;
let cam = camera();
let quart = 0; // quarts de tour donnés à la scène (orienter)
let boussole = null;
let animation = 0;
let dernier = 0;
let temps = 0; // secondes, pour les animations
let horloge = null;
let ui = null;
let rose = null; // la voisine qui guide (rose.js)
let fetes = null; // les fêtes de l'année (calendrier.js)
let journee = null; // les services du jour, le temps, les activités (journee.js)
let activites = null; // la pêche et le potager (activites.js)
let musee = null; // les collections (musee.js)
let livre = null; // le livre de pêche (livre.js)
let surRedimension = null;
let surTouche = null;
let surVisibilite = null;

const maintenant = () => Date.now();
const reduit = () => mouvementReduit();
const ouvertes = () => ilesOuvertes(E);
const etoilesTexte = () => (modeDev() ? '∞' : String(solde()));
const payerEtoiles = (n) => depenserEtoiles(n);
const vibrer = (ms = 12) => { if (lireAmbiance().vibrations) try { navigator.vibrate?.(ms); } catch { /* rien */ } };

/** Une fête ou un temps à l'essai s'arrêtent avec le mode développeur. */
function oublierEssais(e) {
  if (modeDev()) return;
  essayerFete(e, null);
  delete e.meteo.essai;
}
function charger() {
  E = migrer(lire(CLE, null), maintenant());
  ressourcesReelles = { ...E.ressources };
  savoirReel = E.science.savoir;
  oublierEssais(E);
  ouvrirTout(modeDev());
  remplirSiDev();
  disposer(E);
}
/** Mode développeur : ressources illimitées (on remplit le grenier à chaque action). */
function remplirSiDev() {
  if (!modeDev()) return;
  for (const r of RESSOURCES) E.ressources[r] = Math.max(E.ressources[r], 9999);
  E.science.savoir = 9999;
}
function sauver() {
  remplirSiDev();
  if (!modeDev()) E.soldeVu = solde();
  ecrire(CLE, modeDev() ? { ...E, ressources: ressourcesReelles, science: { ...E.science, savoir: savoirReel } } : E);
}

// ---------- Petits morceaux d'affichage ----------

/** Pas de retour à la ligne entre un guillemet (ou un point d'exclamation) et son mot. */

function icone(res, taille = 20) {
  if (res === 'etoiles') return sprite(S.etoile, taille);
  if (res === 'pieces') return sprite(S.piece, taille);
  if (res === 'savoir') return sprite(S.fiole, taille);
  return iconeRes(res, taille);
}
/** Coût sous forme de pastilles ; ce qui manque est en rouge. */
function coutHtml(cout, taille = 20) {
  const m = manque(E, solde(), cout);
  const morceaux = Object.entries(cout).filter(([, v]) => v).map(([r, v]) => `<span class="prix ${m[r] ? 'manque' : ''}">${icone(r, taille)}<b>${v}</b></span>`);
  return morceaux.join('') || '<span class="prix"><b>Gratuit</b></span>';
}
function texteManque(m) {
  return Object.entries(m).map(([r, v]) => (r === 'etoiles' ? pluriel(v, 'étoile') : `${v} ${NOMS_RESSOURCES[r]}`)).join(', ');
}
/** « Il manque 5 pierre. », et comment s'en procurer. */
function direManque(m = {}) {
  const res = RESSOURCES.find((x) => m[x]);
  let comment = 'Récoltez ou aménagez l’île.';
  if (m.etoiles) comment = 'Jouez une partie pour gagner des étoiles.';
  else if (RESSOURCES.some((x) => x !== res && !m[x] && trocMax(E, x) >= m[res])) comment = 'Les bateaux en échangent : « Construire », « L’île », « Troc ».';
  else if (res === 'pierre') comment = dejaConstruit(E, 'carriere') ? 'Cassez des rochers, ou agrandissez votre carrière.' : 'Cassez des rochers, ou bâtissez une carrière.';
  else if (res === 'bois') comment = 'Abattez une forêt, ou agrandissez vos cabanes de bûcheron.';
  else if (res === 'ble') comment = 'Vos champs en donnent : agrandissez-les.';
  return `Il manque ${texteManque(m)}. ${comment}`;
}
const duree = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s} s`;
  if (s >= 3600) { const m = Math.floor((s % 3600) / 60); return `${Math.floor(s / 3600)} h${m ? ` ${String(m).padStart(2, '0')}` : ''}`; }
  return s % 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s / 60} min`;
};
function imageHtml(img, taille) {
  if (img.f === 'b') return bati(img.type, img.niveau, taille, img.teinte);
  if (img.f === 'r') return `<span class="raccord r-${img.nom}" style="--tc:${img.c[0]};--tr:${img.c[1]};--ts:${taille}px" aria-hidden="true"></span>`;
  // l'éolienne : le mât, et son hélice par-dessus
  if (img.helice) return `<span class="avec-helice" style="--ts:${taille}px">${sprite(img.c, taille)}${sprite(S.helice[0], taille)}</span>`;
  if (img.f === 'v') return sprite(img.face, taille);
  return img.f === 's' ? sprite(img.c, taille) : tuile(img.c, taille);
}
const minuscule = (t) => t[0].toLowerCase() + t.slice(1);
/** Pourquoi ce n'est pas encore possible, en une phrase. */
function texteVerrou(v) {
  if (v.jeu) return `Il faut avoir gagné ${pluriel(v.victoires, 'partie')} de ${JEUX_CAMPAGNE[v.jeu]} (${v.faites} pour l’instant).`;
  if (v.decouvertes) return `Il reste ${pluriel(v.decouvertes, 'découverte')} à faire dans ${minuscule(ERES[v.ere].titre)}. Touchez Rose, puis « Découvertes ».`;
  if (v.ere) return `Ce niveau arrive avec ${minuscule(ERES[v.ere].titre)}. Agrandissez la Maison des savants !`;
  return `Les plans de ce niveau arrivent au chapitre ${v.chapitre} de l’histoire. Suivez le carnet de Rose !`;
}
/** Ce qu'il faut pour débloquer un bâtiment ou une décoration : « Chapitre 5 » ou « Beauté 20 ». */
function condition(type) {
  const def = BATIMENTS[type] || DECORS[type], id = DECOUVERTE_DE[type];
  if (def.fete) return 'Se gagne en jouant pendant la fête';
  if (def.musee) return 'Se gagne au musée';
  if (def.niveau) return `Niveau ${def.niveau} de l’île`;
  if (id) return `${DECOUVERTES[id].nom} (ère ${DECOUVERTES[id].ere})`;
  return (def.chapitre || 1) > chapitre(E) ? `Chapitre ${def.chapitre}` : `Beauté ${def.debloque}`;
}
const saison = () => saisonDe(E, new Date());
const nomDe = (type) => (BATIMENTS[type] || DECORS[type]).nom;
const coutDe = (genre, type) => (genre === 'construire' ? BATIMENTS[type].cout[0] : DECORS[type].cout);

/** Position d'un élément de l'interface dans la scène (la scène peut être tournée : on ne lit pas l'écran). */
function posScene(el) {
  let x = 0, y = 0;
  for (let n = el; n && n !== scene; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
}

// ---------- Toute la page, à l'horizontale ----------

/** Pas de requestFullscreen : le navigateur afficherait à chaque fois « Pour quitter le plein écran… », et rien ne permet de le cacher. */
const barreDuTelephone = document.querySelector('meta[name="theme-color"]'), couleurHabituelle = barreDuTelephone?.content;
const MER = '#639BFF';
async function coucherEcran() {
  if (barreDuTelephone) barreDuTelephone.content = MER; // la barre d'état se fond dans la mer
  if (!matchMedia('(pointer: coarse)').matches) return; // sur ordinateur, on reste dans la fenêtre
  const ici = boussole;
  // si le téléphone refuse, c'est la scène qui reste couchée (boussole)
  if (await coucher() && boussole === ici && window.innerWidth >= window.innerHeight) boussole.fixer(quartEcran());
  orienter();
}
/** En quittant l'île, une fois le rideau baissé (demonter) : on ne voit pas l'écran tourner. */
function redresserEcran() {
  if (barreDuTelephone) barreDuTelephone.content = couleurHabituelle;
  redresser();
}

/** La scène reste à l'horizontale, et toujours du même côté du téléphone, même quand celui-ci tourne la page. */
const taille = { l: 0, h: 0, ecran: null };
function orienter() {
  if (!scene) return;
  const W = window.innerWidth, H = window.innerHeight;
  const ecran = quartEcran();
  if (taille.ecran !== null && taille.ecran !== ecran) voiler();
  Object.assign(taille, { l: W, h: H, ecran });
  quart = boussole.quarts(H > W * 1.05, ecran);
  const l = quart % 2 ? H : W, h = quart % 2 ? W : H;
  scene.style.width = `${l}px`;
  scene.style.height = `${h}px`;
  scene.style.transform = ['none', `translate(${W}px, 0) rotate(90deg)`, `translate(${W}px, ${H}px) rotate(180deg)`, `translate(0, ${H}px) rotate(-90deg)`][quart];
  scene.dataset.quart = quart;
  const ancien = { l: cam.l, h: cam.h };
  cam = { ...cam, l, h };
  rendu.dimensionner(l, h, Math.min(2, window.devicePixelRatio || 1));
  if (ancien.l !== l || ancien.h !== h) cam = borner(cam, bornes());
}
const versScene = (cx, cy) => [{ x: cx, y: cy }, { x: cy, y: taille.l - cx }, { x: taille.l - cx, y: taille.h - cy }, { x: taille.h - cy, y: cx }][quart];
/** Le téléphone tourne la page sous nos yeux, et on ne peut pas l'en empêcher : la mer couvre tout, le temps que ce soit fini. */
function voiler() {
  $('.ile-voile', racine)?.remove();
  const voile = document.createElement('div');
  voile.className = 'ile-voile';
  racine.append(voile);
  setTimeout(() => voile.remove(), 650);
}

// ---------- Caméra ----------

/** Jusqu'où la caméra peut aller : tout l'archipel, et assez de mer autour pour centrer n'importe quelle île. */
function bornes() {
  const r = rectMonde(E, 1), mx = Math.max(0, cam.l / cam.z / 2 - 5), my = Math.max(0, cam.h / cam.z / 2 - 4);
  return { x0: r.x0 - mx, y0: r.y0 - my, x1: r.x1 + mx, y1: r.y1 + my };
}
function limitesZoom() {
  const m = rectMonde(E, 1);
  return { min: Math.max(14, Math.min(cam.l / (m.x1 - m.x0), cam.h / (m.y1 - m.y0))), max: 120 };
}
/** La caméra qui montre une île en entier, entre les boutons. */
function cameraPourIle(n, marge = 0.2, cadre = CADRE) {
  const r = rectIle(E.iles[n], n);
  const b = { x0: r.x0 - marge, y0: r.y0 - marge, x1: r.x1 + marge, y1: r.y1 + marge };
  const z = Math.max(limitesZoom().min, Math.min(96, zoomPourVoir(cam, b, cadre))); // une île immense ne tient pas toujours à l'écran : on en voit le milieu
  return { ...cam, z, ...centrePourVoir(cam, b, z, cadre) };
}
function volerVers(cible, ms = 650) {
  const fin = borner({ ...cam, ...cible, l: cam.l, h: cam.h }, bornes());
  if (reduit()) { cam = fin; ui.vol = null; return; }
  ui.vol = { de: { ...cam }, vers: fin, debut: temps, duree: ms / 1000 };
  ui.inertie = null;
}
/** S'assure qu'une case est bien visible (et pas sous les boutons) ; sinon la caméra y va. */
function montrerCase(n, k, zoom = null) {
  const [x, y] = coord(k), c = centreCase(E.iles[n], n, x, y);
  const p = versEcran(cam, c.x, c.y);
  const dedans = p.x > 90 && p.x < cam.l - 90 && p.y > MARGES.haut + 30 && p.y < cam.h - MARGES.bas - 20;
  if (dedans && !zoom) return;
  volerVers({ x: c.x, y: c.y + (MARGES.bas - MARGES.haut) / 2 / (zoom || cam.z), z: zoom || cam.z });
}

// ---------- La boucle d'animation ----------

function etatDessin() {
  const sel = ui.selection;
  let fantome = null, propositions = null, deplacement = null;
  if (ui.mode === 'poser' || ui.mode === 'deplacer') {
    const p = ui.pose;
    propositions = { n: p.n, gains: p.gains, meilleur: p.meilleur };
    const gain = p.gains.get(p.cle);
    fantome = { n: p.n, cle: p.cle, image: imagePose(p), valide: p.gains.has(p.cle), gain: gain ?? null };
    if (ui.mode === 'deplacer') deplacement = { n: p.n, de: p.de };
  }
  return {
    E, cam, t: maintenant(), temps, ouvertes: ouvertes(), vie, reduit: reduit(),
    selection: ui.mode === 'libre' && sel ? sel : null,
    propositions, fantome, deplacement,
    agrandir: ui.mode === 'agrandir' ? ui.agrandir : null,
    agrandirChoix: ui.mode === 'agrandir' ? ui.agrandirChoix : null,
    guide: ui.guide?.cible?.genre === 'case' ? ui.guide.cible : null,
    ciel: ui.temps, arcVu: ui.arcVu, voeuFait: ui.voeuFait, demandes: ui.mode === 'libre' && !sel ? ui.demandes : [], // une case choisie : son nom s'écrit là où flottent leurs bulles
    saison: saison(), nuit: ui.nuit, fete: ui.fete, phare: etapePhare(E), appelPhare: ui.mode === 'libre' && ui.chapitrePret,
  };
}

let derniereAction = 0;
let image = 0;
function boucle(t) {
  animation = requestAnimationFrame(boucle);
  if (!racine) return;
  // au repos depuis un moment : une image sur deux suffit (la batterie dit merci)
  image++;
  if (t - derniereAction > 20000 && !ui.vol && !ui.inertie && image % 2) return;
  const dt = Math.min(0.05, Math.max(0, (t - dernier) / 1000));
  dernier = t;
  temps += dt;
  // l'écran a changé de taille (rotation, barre du navigateur…) sans prévenir : on se recale
  if (window.innerWidth !== taille.l || window.innerHeight !== taille.h || quartEcran() !== taille.ecran) orienter();
  if (ui.vol) {
    const p = (temps - ui.vol.debut) / ui.vol.duree;
    cam = entre(ui.vol.de, ui.vol.vers, p);
    if (p >= 1) ui.vol = null;
  } else if (ui.inertie) {
    cam = { ...cam, x: cam.x - (ui.inertie.vx * dt) / cam.z, y: cam.y - (ui.inertie.vy * dt) / cam.z };
    const frein = Math.exp(-dt * 5);
    ui.inertie = { vx: ui.inertie.vx * frein, vy: ui.inertie.vy * frein };
    if (Math.hypot(ui.inertie.vx, ui.inertie.vy) < 8) ui.inertie = null;
  }
  cam = borner(cam, bornes());
  const a = versMonde(cam, 0, 0), b = versMonde(cam, cam.l, cam.h);
  if (!reduit()) vie.maj(dt, { x0: a.x, y0: a.y, x1: b.x, y1: b.y });
  rendu.dessiner(etatDessin());
  placerEtiquettes();
  // l'île qu'on regarde (pour le titre et les constructions)
  const centre = versMonde(cam, cam.l / 2, cam.h / 2);
  const proche = ileProche(E, ouvertes(), centre.x, centre.y);
  if (proche !== E.active && ui.mode === 'libre' && !ui.vol) { E.active = proche; majRuban(); }
  // perdue en mer ? le nom de l'île revient, et le toucher y ramène
  const r = rectIle(E.iles[E.active], E.active), perdue = !ui.vol && (r.x1 < a.x + 0.7 || r.x0 > b.x - 0.7 || r.y1 < a.y + 0.7 || r.y0 > b.y - 0.7);
  if (perdue !== ui.perdue) { ui.perdue = perdue; $('.hud-hc', scene).classList.toggle('perdue', perdue); majRuban(); }
}

/** Le nom au-dessus de la case choisie, et les boutons ✓ ✗ à côté du fantôme : ils suivent la caméra. */
function placerEtiquettes() {
  const etiquette = $('#ile-etiquette', scene);
  const cible = ui.mode === 'libre' ? ui.selection : null;
  if (cible) {
    const [x, y] = coord(cible.cle), c = centreCase(E.iles[cible.n], cible.n, x, y);
    const p = versEcran(cam, c.x, c.y - 0.5);
    etiquette.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y - 12)}px) translate(-50%, -100%)`;
  }
  const valider = $('#ile-valider', scene);
  const suivie = (ui.mode === 'poser' || ui.mode === 'deplacer') && ui.pose ? { n: ui.pose.n, cle: ui.pose.cle }
    : ui.mode === 'agrandir' && ui.agrandirChoix ? { n: ui.agrandir, cle: ui.agrandirChoix } : null;
  if (suivie) {
    const [x, y] = coord(suivie.cle), c = centreCase(E.iles[suivie.n], suivie.n, x, y);
    const p = versEcran(cam, c.x, c.y);
    const l = valider.offsetWidth || 140, h = valider.offsetHeight || 64;
    let px = p.x + cam.z * 0.55 + 10, py = p.y - h / 2;
    if (px + l > cam.l - 8) px = p.x - cam.z * 0.55 - 10 - l;
    px = Math.max(8, Math.min(cam.l - l - 8, px));
    py = Math.max(MARGES.haut - 10, Math.min(cam.h - h - 8, py));
    valider.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
  }
}

// ---------- Le temps passe ----------

function deblocages() {
  return { ouvertes: ouvertes(), debloques: [...ORDRE_BATIMENTS, ...ORDRE_DECORS].filter((t) => estDebloque(E, t)) };
}

async function tic() {
  if (!racine || document.hidden) return;
  majHeure();
  if (nouveauJour()) sauver();
  // elle hésite depuis un moment ? Rose propose quelque chose (pas plus d'une fois toutes les deux minutes)
  if (ui.mode === 'libre' && !ui.visite && !ui.fenetre && !ui.guide && !ui.selection && performance.now() - Math.max(derniereAction, ui.dernierConseil || 0) > 40000 && performance.now() - (ui.dernierConseil || 0) > 120000) { ui.dernierConseil = performance.now(); donnerConseil(); }
  // pendant une fenêtre ou une pose, on attend : tout se calcule à partir de l'heure, rien n'est perdu
  if (ui.fenetre || ui.visite || ui.mode !== 'libre') { majHud(); return; }
  const avant = deblocages();
  const evenements = actualiser(E, maintenant());
  if (evenements.length) {
    sauver();
    for (const ev of evenements) celebrer(ev);
  }
  vie.peupler(E);
  majHud();
  majActions(true);
  const savants = E.science.annonces.length > 0;
  if (savants) await annoncerScience();
  if (evenements.length || ui.aAnnoncer) await annoncerDeblocages(avant);
  if (evenements.length || savants) suivreRose();
}
function majHeure() {
  const d = new Date();
  ui.nuit = E.jour === 'clair' ? 0 : nuit(d.getHours() + d.getMinutes() / 60);
  ui.temps = tempsDe(E, d, saison());
  if (ui.temps.essai && ui.temps.id === 'etoiles') ui.nuit = 1; // à l'essai (mode développeur) : les étoiles veulent la nuit
  ui.arcVu = E.meteo.arc === E.nature.jour;
  ui.voeuFait = E.meteo.voeu === E.nature.jour;
  definirFond(bruitsDuMoment());
}
/** Ce qu'on entend sur l'île : la mer, les oiseaux ou les grillons selon l'heure et la saison, et le temps qu'il fait. */
function bruitsDuMoment() {
  const nuitee = ui.nuit > 0.5, hiver = saison() === 'hiver', ciel = ui.temps.id;
  if (ciel === 'pluie') return ['mer', 'pluie'];
  return ['mer', ...(ciel === 'neige' ? ['vent'] : nuitee ? (hiver ? ['chouette'] : ['grillons', 'chouette']) : hiver ? ['mouettes'] : ['oiseaux', 'mouettes']), ...(ciel === 'etoiles' ? ['scintille'] : [])];
}
/** Un nouveau matin : des appâts, des papillons, et deux voisins qui passent. Et s'il pleut, le potager est arrosé. Vrai si quelque chose a changé. */
function nouveauJour() {
  const d = new Date(), fleurs = E.iles.reduce((s, ile) => s + Object.values(ile.cases).filter((c) => FLEURIS.has(c.type)).length, 0);
  const change = matin(E, d, saison(), fleurs), demandes = demanderServices(E, d, saison());
  const arrosees = ui.temps.id === 'pluie' ? pluieAuJardin(E, maintenant()) : 0;
  if (arrosees && !ui.fenetre) dire('La pluie arrose votre potager : tout poussera deux fois plus vite.');
  return change || demandes || arrosees > 0;
}
/** Au premier chapitre, Rose enchaîne : une chose faite, elle montre la suivante. */
function suivreRose() {
  if (!scene || ui.mode !== 'libre' || ui.fenetre) return;
  const x = rose.etape();
  if (x) return montrerGuide(x.texte, x.cible, 20000, x.humeur);
  rose.rappeler();
}

/** Les effets quand quelque chose se termine. */
function celebrer(ev) {
  const ile = E.iles[ev.n], [x, y] = coord(ev.cle), c = centreCase(ile, ev.n, x, y);
  if (ev.genre === 'pousse') {
    const quoi = ev.terrain === 'caillou' ? 'cailloux' : 'feuilles';
    if (ev.n < ouvertes()) { rendu.gerbe(c.x, c.y, quoi, temps); son[quoi](); }
    return;
  }
  if (ev.genre === 'tresor') {
    if (ev.n < ouvertes()) dire('Une bouteille s’est échouée sur la plage ! Touchez-la.');
    return;
  }
  rendu.pop(ev.n, ev.cle, 'fini', temps);
  if (ev.genre === 'construit' || ev.genre === 'agrandi') {
    rendu.gerbe(c.x, c.y, 'poussiere', temps);
    rendu.gerbe(c.x, c.y - 0.2, 'etoiles', temps);
    rendu.texte(c.x, c.y - 0.6, `+${ev.gain} beauté`, temps, '#ffe066');
    const nom = BATIMENTS[ev.type].nom;
    dire(ev.genre === 'construit' ? `${nom} : c’est construit !` : `${nom} : niveau ${ev.niveau} !`);
    son.fini();
    vibrer(20);
  } else {
    const quoi = ['casser', 'cailloux'].includes(ev.action) ? 'cailloux' : ['creuser', 'combler'].includes(ev.action) ? 'eau' : 'feuilles';
    rendu.gerbe(c.x, c.y, quoi, temps);
    son[quoi]();
    const gain = Object.entries(ev.gain).map(([r, q]) => `+${q} ${NOMS_RESSOURCES[r]}`).join(' ');
    if (gain) {
      rendu.texte(c.x, c.y - 0.5, gain, temps);
      for (const [r, q] of Object.entries(ev.gain)) voler(c, r, q);
    }
    dire(`${AMENAGEMENTS[ev.action].nom} : c’est fait !`);
  }
  if (ui.selection?.n === ev.n && ui.selection.cle === ev.cle) majActions();
}

async function annoncerIle(n) {
  const choix = await fenetre({
    classe: 'nouveau', titre: 'Une nouvelle île !',
    corps: `<div class="rayons" aria-hidden="true"></div><div class="nouveau-image">${ilot(3, 2, 30, [T.foret, null, T.montagne, null, T.foret, null])}</div>
      <p class="nouveau-nom">${ILES[n].nom}</p><p>Les nuages se lèvent : une nouvelle île est apparue au large. Vous pourrez y construire encore plus.</p>`,
    boutons: [{ id: 'plus-tard', texte: 'Plus tard' }, { id: 'voir', texte: 'Aller la voir', classe: 'vert' }],
  });
  rendu.devoiler(n, temps + (choix === 'voir' ? 0.5 : 0));
  vie.oublier();
  vie.peupler(E);
  if (!scene) return;
  if (choix === 'voir') {
    E.active = n;
    volerVers(cameraPourIle(n), 1100);
    majRuban();
    await new Promise((ok) => setTimeout(ok, reduit() ? 300 : 2600)); // le temps de la découvrir
  }
}

async function annoncerDeblocages(avant) {
  if (!scene) return;
  // elle pose encore, ou elle agrandit : on ne coupe pas son geste, tout sera annoncé d'un coup à la fin
  if (ui.mode !== 'libre') { ui.aAnnoncer ??= avant; return; }
  avant = ui.aAnnoncer || avant;
  ui.aAnnoncer = null;
  const nouveaux = [...ORDRE_BATIMENTS, ...ORDRE_DECORS].filter((t) => estDebloque(E, t) && !avant.debloques.includes(t) && !DECOUVERTE_DE[t] && !estCadeau(t) && !DECORS[t]?.niveau); // les découvertes et les niveaux ont leur propre annonce
  if (ouvertes() > avant.ouvertes) await annoncerIle(ouvertes() - 1);
  if (nouveaux.length || ouvertes() > avant.ouvertes) majHud();
  if (!scene || (await annoncerNiveau(nouveaux)) || !nouveaux.length) return;
  const def = BATIMENTS[nouveaux[0]] || DECORS[nouveaux[0]];
  rendu.gerbe(cam.x, cam.y, 'confettis', temps);
  const r = await fenetre({
    classe: 'nouveau', titre: 'Nouveau !',
    corps: `<div class="rayons" aria-hidden="true"></div>${nouveaux.length > 1 ? nouveautes(nouveaux) : `<div class="nouveau-image">${imageHtml(imageType(nouveaux[0]), 112)}</div><p class="nouveau-nom">${def.nom}</p><p>${def.desc}.</p>`}
      <p class="petit">Votre île est de plus en plus belle : tout est dans « Construire ».</p>`,
    boutons: [{ id: 'voir', texte: nouveaux.length > 1 ? 'Les voir' : 'Voir', classe: 'orange' }, { id: 'ok', texte: 'Super !', classe: 'vert' }],
  });
  if (r === 'voir') return voirNouveaute(nouveaux);
}
/** Plusieurs nouveautés d'un coup : leurs images et leurs noms, dans une seule fenêtre. */
const nouveautes = (types) => `<div class="niveau-neufs">${types.map((t) => `<span>${DECORS[t] && S.decor[t] ? sprite(S.decor[t], types.length > 3 ? 56 : 84) : imageHtml(imageType(t), types.length > 3 ? 56 : 84)}<b>${nomDe(t)}</b></span>`).join('')}</div>`;
/** La boutique, ouverte sur la nouveauté (un bâtiment d'abord). */
function voirNouveaute(types) {
  if (!scene) return;
  const t = types.find((x) => BATIMENTS[x]) || types[types.length - 1];
  return ouvrirBoutique({ onglet: rayonDe(t), montrer: t });
}
/** L'île passe un niveau : un petit cadeau d'étoiles, et tout ce qui vient d'arriver (`nouveaux`) dans la même fenêtre. Vrai si elle s'est montrée. */
async function annoncerNiveau(nouveaux = []) {
  if (toutEstOuvert() || !scene) return false;
  const vu = E.niveauVu, c = cadeauNiveau(E);
  sauver();
  if (!c) return false;
  const neufs = [...nouveaux, ...DECORS_NIVEAU.filter((t) => DECORS[t].niveau > vu && DECORS[t].niveau <= c.niveau)], batiment = neufs.find((t) => BATIMENTS[t]);
  ajouterEtoiles(c.etoiles, 'niveau');
  sauver();
  rendu.gerbe(cam.x, cam.y, 'confettis', temps);
  const r = await fenetre({
    classe: 'nouveau', titre: `Île de niveau ${c.niveau} !`,
    corps: `<div class="rayons" aria-hidden="true"></div><div class="cadeau"><b>+${c.etoiles}</b> ${icone('etoiles', 44)}</div>
      ${neufs.length ? `<p>${batiment ? 'Et du nouveau dans « Construire »' : neufs.length > 1 ? 'Et de nouvelles décorations, à poser quand vous voulez' : 'Et une nouvelle décoration, à poser quand vous voulez'} :</p>${nouveautes(neufs)}` : '<p>Votre archipel est de plus en plus beau. Voici un petit cadeau !</p>'}`,
    boutons: [...(neufs.length ? [{ id: 'voir', texte: 'La voir', classe: 'orange' }] : []), { id: 'ok', texte: 'Merci !', classe: 'vert' }].map((b) => (b.id === 'voir' && neufs.length > 1 ? { ...b, texte: 'Les voir' } : b)),
  });
  majHud();
  if (r === 'voir') await voirNouveaute(neufs);
  return true;
}

// ---------- L'interface (HUD) ----------

function dire(html, ms = 4200) {
  const el = $('#ile-toast', scene);
  if (!el) return;
  el.innerHTML = typo(html);
  el.hidden = !html;
  el.classList.remove('montre');
  void el.offsetWidth;
  el.classList.add('montre');
  clearTimeout(dire.minuterie);
  if (html) dire.minuterie = setTimeout(() => { el.hidden = true; }, ms);
}

let dernieresRessources = null;
function majHud() {
  if (!scene) return;
  // étoiles (en haut à droite) ; les autres réserves ne se montrent que lorsqu'elles changent, ou quand on touche les étoiles
  const valeurs = {
    etoiles: etoilesTexte(), ...Object.fromEntries(RESSOURCES.map((r) => [r, modeDev() ? '∞' : String(E.ressources[r])])),
    pieces: modeDev() ? '∞' : String(soldePieces()), habitants: String(habitants(E)),
  };
  for (const [r, v] of Object.entries(valeurs)) {
    const el = $(`.capsule[data-res="${r}"] b`, scene);
    if (!el || el.textContent === v) continue;
    const monte = dernieresRessources && Number(v) > Number(dernieresRessources[r]);
    el.textContent = v;
    el.closest('.capsule').setAttribute('aria-label', `${v} ${{ etoiles: 'étoiles', habitants: 'habitants' }[r] || NOMS_RESSOURCES[r]}`);
    if (dernieresRessources) montrerReserve(r);
    if (monte && !reduit()) el.closest('.capsule').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 320 });
  }
  dernieresRessources = valeurs;
  // le niveau de l'île (en haut à gauche) : son bord doré se remplit ; la beauté s'écrit à côté quand elle change
  const p = progressionIle(E), part = p.vers === null ? 1 : (p.beaute - p.de) / (p.vers - p.de);
  $('#ile-niveau-n', scene).textContent = String(p.niveau);
  $('.niveau-badge', scene).style.setProperty('--part', part);
  $('#ile-beaute', scene).textContent = `Beauté ${p.beaute}`;
  $('#ile-jauge', scene).style.width = `${Math.round(part * 100)}%`;
  const prochain = paliers().find((x) => x.seuil > p.beaute);
  $('#ile-prochain', scene).textContent = prochain ? `${prochain.seuil} : ${prochain.nom}` : p.vers === null ? 'Une merveille !' : `Niveau ${p.niveau + 1} : ${p.vers}`;
  $('#ile-niveau', scene).setAttribute('aria-label', `Île de niveau ${p.niveau}, beauté ${p.beaute}. Ce qu’elle débloque`);
  if (ui.beauteVue !== undefined && ui.beauteVue !== p.beaute) unMoment($('#ile-niveau', scene), 'ouvert', 4500);
  ui.beauteVue = p.beaute;
  ui.fete = fetes.enCours()?.effet || null;
  ui.demandes = journee.demandes();
  ui.arcVu = E.meteo.arc === E.nature.jour;
  ui.voeuFait = E.meteo.voeu === E.nature.jour;
  // tout ramasser
  const t = maintenant();
  const q = recoltesPretes(E, t, ouvertes());
  const b = $('#ile-ramasser', scene);
  b.hidden = q === 0;
  $('#ile-ramasser .compte', scene).textContent = String(q);
  // Rose : tout le reste est rangé derrière son portrait ; une pastille dit combien de choses attendent
  ui.chapitrePret = Boolean(rose.resume()?.pret);
  const attend = ui.demandes.length + (savoirPret() ? 1 : 0), pr = $('#ile-carnet .compte', scene);
  pr.hidden = !ui.chapitrePret && !attend;
  pr.textContent = ui.chapitrePret ? '!' : String(attend);
  pr.classList.toggle('pret', ui.chapitrePret || ui.demandes.some((x) => x.pret));
  $('#ile-carnet', scene).setAttribute('aria-label', `Rose : le carnet, votre journée, les découvertes et les options${ui.chapitrePret ? '. Le chapitre est terminé !' : attend ? `. ${pluriel(attend, 'chose')} à voir` : ''}`);
  majRuban();
}

/** Les savants peuvent faire une découverte tout de suite. */
/** Où en est la recherche en cours, de 0 à 100. */
const partRecherche = (r, t) => Math.floor(Math.min(1, Math.max(0, (t - r.debut) / Math.max(1, r.fin - r.debut))) * 100);
const savoirPret = () => !E.science.enCours && Boolean(trouver(E, 'academie')) && decouvertesDe(ere(E)).some((id) => !empechement(E, id, true));

/** Montre un élément discret pendant un moment (la classe s'enlève toute seule). */
const moments = new WeakMap();
function unMoment(el, classe, ms) {
  if (!el) return;
  el.classList.add(classe);
  clearTimeout(moments.get(el));
  moments.set(el, setTimeout(() => el.classList.remove(classe), ms));
}
/** Une réserve (bois, pierre…) se montre sous les étoiles, le temps qu'on la voie changer. */
const montrerReserve = (res) => { if (res !== 'etoiles') unMoment($(`.capsule[data-res="${res}"]`, scene), 'vue', 3800); };
/** Toutes les réserves, en touchant les étoiles ; toucher l'île les range. */
function ouvrirReserves(oui) {
  if (!scene) return;
  $('#ile-res', scene).classList.toggle('ouvert', oui);
  $('#ile-etoiles', scene).setAttribute('aria-expanded', String(oui));
}

/** Le nom de l'île s'affiche en arrivant (et ses flèches, quand il y a plusieurs îles), puis s'efface. */
function majRuban() {
  if (!scene) return;
  const n = E.active, o = ouvertes();
  if (ui.rubanVu !== n) { ui.rubanVu = n; unMoment($('.hud-hc', scene), 'vu', 3600); }
  $('#ile-nom', scene).textContent = ui.perdue ? `Revenir à ${minuscule(ILES[n].nom)}` : ILES[n].nom;
  $('#ile-prec', scene).hidden = o < 2;
  $('#ile-suiv', scene).hidden = o < 2;
  $('#ile-prec', scene).disabled = n === 0;
  $('#ile-suiv', scene).disabled = n >= o - 1;
}

/** Les réserves : l'icône, le nombre en gros. Seules les étoiles restent toujours à l'écran. */
function capsules() {
  const capsule = (res, ic) => `<button class="capsule" data-res="${res}"><b>0</b><span class="capsule-ic">${ic}</span></button>`;
  return [
    `<button class="capsule capsule-etoiles" data-res="etoiles" id="ile-etoiles" aria-label="Étoiles" aria-expanded="false" aria-controls="ile-res"><i class="chevron">${ICONE.bas}</i><b>0</b><span class="capsule-ic">${icone('etoiles', 32)}</span></button>`,
    ...RESSOURCES.map((r) => capsule(r, icone(r, 30))),
    capsule('pieces', sprite(S.piece, 32)),
    capsule('habitants', sprite(S.habitant(4, 0), 32)),
  ].join('');
}

// ---------- Sélection et actions (en bas au centre) ----------

/** Des canards, un pont, un jet d'eau : l'étang reste là, dessous. On y pêche au premier toucher ; au deuxième, on s'occupe de la décoration. */
const surEtang = (c) => DECORS[c?.type]?.sur === 'etang';

function infosCase(n, k, dessus = false) {
  const ile = E.iles[n], [x, y] = coord(k), c = ile.cases[k], w = ile.travaux[k], t = maintenant();
  if (surEtang(c) && !dessus) return { nom: NOMS_TERRAIN.etang, sous: `Touchez encore pour : ${minuscule(DECORS[c.type].nom)}` };
  if (c) {
    const def = BATIMENTS[c.type] || DECORS[c.type];
    let sous = BATIMENTS[c.type] ? `Niveau ${c.niveau} sur ${niveauMax(c.type)}` : `${pointsCase(ile, x, y)} de beauté`;
    if (c.type === 'academie') sous = E.science.enCours ? `${DECOUVERTES[E.science.enCours.id].nom} · ${partRecherche(E.science.enCours, t)}\u00a0%` : ERES[ere(E)].titre;
    if (c.chantier) sous = c.niveau === 0 ? `En construction · ${duree(c.chantier.fin - t)}` : `Vers le niveau ${c.chantier.vers} · ${duree(c.chantier.fin - t)}`;
    return { nom: def.nom, sous };
  }
  if (w) return { nom: AMENAGEMENTS[w.action].nom, sous: `Encore ${duree(w.fin - t)}` };
  if (E.tresor && E.tresor.n === n && E.tresor.cle === k) return { nom: 'Une bouteille !', sous: 'Touchez-la' };
  const terrain = terrainDe(ile, x, y);
  if (terrain === 'eau') return { nom: estCote(ile, x, y) ? 'Bord de mer' : 'La mer', sous: estCote(ile, x, y) && estDebloque(E, 'port') ? 'On peut y construire un port' : '' };
  const sous = { foret: 'Du bois à couper', montagne: 'De la pierre à casser', buisson: 'Il a poussé tout seul', caillou: 'Ils gênent un peu' }[terrain] || '';
  return { nom: NOMS_TERRAIN[terrain], sous };
}

/** Les boutons ronds proposés pour la case choisie. */
function actionsPour(n, k, dessus = false) {
  const ile = E.iles[n], [x, y] = coord(k), c = ile.cases[k], w = ile.travaux[k], t = maintenant();
  const out = [];
  const prix = prixFinir(ile, x, y, t);
  const pecherEtang = { id: 'pecher:etang', texte: 'Pêcher', image: sprite(S.bouchon, 40), couleur: 'bleu' };
  if (surEtang(c) && !dessus) return [pecherEtang, { id: 'dessus', texte: 'Décoration', image: sprite(S.decor[c.type], 40), couleur: 'orange' }];
  if (c) {
    const bat = BATIMENTS[c.type];
    out.push({ id: 'info', texte: 'Infos', icone: ICONE.info, couleur: 'bleu' });
    if (c.type === 'academie' && c.niveau > 0) out.push({ id: 'recherche', texte: 'Découvrir', image: sprite(S.fiole, 40), couleur: 'bleu' });
    if (c.type === 'potager' && c.niveau > 0) out.push({ id: 'jardiner', texte: 'Jardiner', image: sprite(S.arrosoir, 40), couleur: 'vert' });
    if (c.type === 'musee' && c.niveau > 0) out.push({ id: 'musee', texte: 'Visiter', icone: ICONE.livre, couleur: 'jaune' });
    if (c.type === 'atelier' && c.niveau > 0) out.push({ id: 'boutique-pieces', texte: 'Boutique', image: sprite(S.lots.sachet, 40), couleur: 'orange' });
    if (c.type === 'port' && c.niveau > 0) out.push({ id: 'pecher:mer', texte: 'Pêcher', image: sprite(S.bouchon, 40), couleur: 'bleu' });
    if (bat && c.niveau > 0 && !c.chantier && c.niveau < niveauMax(c.type)) out.push({ id: 'ameliorer', texte: c.type === 'academie' ? 'Nouvelle ère' : 'Améliorer', icone: ICONE.monter, couleur: 'vert', prix: bat.cout[c.niveau] });
    if (bat?.jeu && c.niveau > 0 && !c.chantier) out.push({ id: `jouer:${bat.jeu}`, texte: 'Jouer', icone: ICONE.etoile, couleur: 'jaune' });
    if (bat && stock(ile, x, y, t) > 0) out.push({ id: 'ramasser', texte: 'Ramasser', icone: ICONE.panier, couleur: 'vert' });
    if (prix !== null) out.push({ id: 'finir', texte: 'Finir', icone: ICONE.eclair, couleur: 'violet', prix: { etoiles: prix } });
    if (TEINTABLES.includes(c.type) && c.niveau > 0 && Object.keys(TEINTES).some((k2) => k2 && teinteOuverte(E, k2))) out.push({ id: 'teinte', texte: 'Couleur', icone: ICONE.pinceau, couleur: 'orange' });
    if (peutTourner(c.type)) out.push({ id: 'tourner', texte: MODELES.includes(c.type) ? 'Changer' : 'Tourner', icone: ICONE.tourner, couleur: 'vert' });
    if (peutDecaler(c.type)) out.push({ id: 'decaler', texte: 'Décaler', icone: ICONE.decaler, couleur: 'vert' });
    out.push({ id: 'deplacer', texte: 'Déplacer', icone: ICONE.deplacer, couleur: 'bleu' });
    out.push({ id: 'retirer', texte: 'Retirer', icone: ICONE.poubelle, couleur: 'rouge' });
    return out;
  }
  if (w) return prix !== null ? [{ id: 'finir', texte: 'Finir', icone: ICONE.eclair, couleur: 'violet', prix: { etoiles: prix } }] : [];
  const terrain = terrainDe(ile, x, y);
  const amenagement = (action) => {
    const a = AMENAGEMENTS[action];
    if (!peutAmenager(ile, x, y, action)) return;
    const gain = Object.entries(a.gain).map(([r, v]) => `+${v} ${NOMS_RESSOURCES[r]}`).join(' ');
    out.push({ id: `amenager:${action}`, texte: a.nom.replace(/ (la forêt|les rochers|des arbres|un étang|l’étang|les cailloux)$/, ''), image: sprite(OUTILS[action], 40), couleur: 'bois', prix: Object.keys(a.cout).length ? a.cout : null, note: gain });
  };
  if (terrain === 'herbe') {
    out.push({ id: 'construire-ici', texte: 'Construire', icone: ICONE.marteau, couleur: 'orange' });
    amenagement('planter');
    amenagement('creuser');
  } else if (terrain === 'foret') amenagement('abattre');
  else if (terrain === 'montagne') amenagement('casser');
  else if (terrain === 'etang') { out.push(pecherEtang, { id: 'construire-ici', texte: 'Décorer', icone: ICONE.marteau, couleur: 'orange' }); amenagement('combler'); }
  else if (terrain === 'buisson') amenagement('debroussailler');
  else if (terrain === 'caillou') amenagement('cailloux');
  else if (estCote(ile, x, y)) {
    out.push({ id: 'pecher:mer', texte: 'Pêcher', image: sprite(S.bouchon, 40), couleur: 'bleu' });
    if (estDebloque(E, 'port')) out.push({ id: 'construire-ici', texte: 'Un port', icone: ICONE.marteau, couleur: 'orange' });
  }
  return out;
}

let signatureActions = '';
function majActions(seulementSiChange = false) {
  if (!scene) return;
  const boite = $('#ile-actions', scene), etiquette = $('#ile-etiquette', scene);
  const sel = ui.mode === 'libre' ? ui.selection : null;
  if (!sel) {
    if (!boite.hidden || !etiquette.hidden) { boite.hidden = true; etiquette.hidden = true; signatureActions = ''; scene.classList.remove('choix-actif'); }
    return;
  }
  const infos = infosCase(sel.n, sel.cle, sel.dessus);
  const actions = actionsPour(sel.n, sel.cle, sel.dessus);
  const qui = `${sel.n}|${sel.cle}|${sel.dessus ? 1 : 0}|`, sig = `${qui}${JSON.stringify(actions)}|${etoilesTexte()}|${JSON.stringify(E.ressources)}`;
  etiquette.innerHTML = `<b>${infos.nom}</b>${infos.sous ? `<small>${infos.sous}</small>` : ''}`;
  etiquette.hidden = false;
  if (seulementSiChange && sig === signatureActions) return;
  const nouveau = boite.hidden || !signatureActions.startsWith(qui);
  signatureActions = sig;
  if (nouveau) laisserArriver(250);
  boite.innerHTML = actions.map((a) => `
    <button class="action ${a.couleur}" data-action="${a.id}">
      <span class="action-rond">${a.image || a.icone}</span>
      <span class="action-texte">${a.texte}</span>
      ${a.prix ? `<span class="action-prix">${coutHtml(a.prix, 16)}</span>` : a.note ? `<span class="action-prix"><span class="prix"><b>${a.note}</b></span></span>` : ''}
    </button>`).join('');
  boite.hidden = actions.length === 0;
  scene.classList.toggle('choix-actif', !boite.hidden);
  if (nouveau && !reduit()) {
    [...boite.children].forEach((b, i) => b.animate([{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 40, easing: 'cubic-bezier(.34, 1.56, .64, 1)', fill: 'backwards' }));
  }
}

function choisir(n, k, dessus = false) {
  ui.selection = { n, cle: k, dessus };
  rendu.pop(n, k, 'choisi', temps);
  majActions();
  montrerCase(n, k);
}
function deselectionner() {
  ui.selection = null;
  majActions();
}

// ---------- Toucher le monde ----------

function cibleSous(p) {
  // deux bulles se touchent parfois : la plus proche du doigt gagne
  let mieux = null, d = Infinity;
  for (const c of rendu.cibles) {
    if (p.x < c.x0 - 6 || p.x > c.x1 + 6 || p.y < c.y0 - 6 || p.y > c.y1 + 6) continue;
    const e = Math.hypot(p.x - (c.x0 + c.x1) / 2, p.y - (c.y0 + c.y1) / 2);
    if (e <= d) { d = e; mieux = c; }
  }
  return mieux;
}

async function toucher(p) {
  if (ui.fenetre || ui.visite) return;
  fermerGuide();
  ui.inertie = null;
  const cible = cibleSous(p);
  if (cible?.genre === 'tresor') return ouvrirBouteille();
  if (ui.mode === 'libre' && cible) {
    if (cible.genre === 'papillon') return approcher(cible.i);
    if (cible.genre === 'service') { deselectionner(); return journee.toucherVoisin(cible.i); }
    if (cible.genre === 'jardin') { deselectionner(); return activites.jardiner(); }
    if (cible.genre === 'voeu' || cible.genre === 'arc') {
      if (cible.genre === 'arc') for (const g of ['etoiles', 'confettis']) rendu.gerbe(cible.x, cible.y, g, temps);
      return journee.surpriseDuCiel(cible.genre);
    }
  }
  const w = versMonde(cam, p.x, p.y);
  const sous = cible?.genre === 'bulle' ? { n: cible.n, cle: cible.cle } : caseSous(E, ouvertes(), w.x, w.y);
  if (ui.mode === 'poser' || ui.mode === 'deplacer') return toucherEnPose(sous);
  if (ui.mode === 'agrandir') return toucherEnAgrandissant(sous);
  if (!sous && surRocher(w.x, w.y)) { deselectionner(); return rose.carnet(); }
  if (!sous) {
    // une île encore dans les nuages ?
    for (let n = ouvertes(); n < E.iles.length; n++) {
      const r = rectIle(E.iles[n], n);
      if (w.x >= r.x0 && w.x < r.x1 && w.y >= r.y0 && w.y < r.y1) {
        return dire(`<b>${ILES[n].nom}</b> sortira de la brume au chapitre ${ILES[n].chapitre} de l’histoire. Suivez le carnet de Rose !`);
      }
    }
    return deselectionner();
  }
  const ile = E.iles[sous.n], [x, y] = coord(sous.cle), c = ile.cases[sous.cle];
  // toucher un bâtiment qui a une récolte prête : on ramasse tout de suite ; sinon il s'ouvre, avec « Ramasser » s'il y a déjà un peu
  if (c && BATIMENTS[c.type] && recoltePrete(ile, x, y, maintenant()) && !(ui.selection?.n === sous.n && ui.selection.cle === sous.cle)) {
    recolter(sous.n, sous.cle);
    return;
  }
  if (ui.selection && ui.selection.n === sous.n && ui.selection.cle === sous.cle) return surEtang(c) && !ui.selection.dessus ? choisir(sous.n, sous.cle, true) : deselectionner();
  if (sous.n !== E.active) { E.active = sous.n; majRuban(); }
  vibrer(8);
  son.touche();
  choisir(sous.n, sous.cle);
}

/** Un papillon du jour qu'on touche : il rejoint la collection, et reprend son vol. */
async function approcher(i) {
  const a = vie.entites.find((x) => x.visiteur === i && x.espece), g = attraper(E, i, new Date());
  if (!g) return;
  if (a) { const n = a.n, ile = E.iles[n]; rendu.gerbe(ile ? a.x + centreCase(ile, n, 0, 0).x - 0.5 : cam.x, a.y + centreCase(ile, n, 0, 0).y - 0.9, 'etoiles', temps); }
  vie.peupler(E);
  await activites.papillonVu(g);
  if (scene) majHud();
}
/** « Le voir » : la caméra va vers un papillon du jour. */
function montrerPapillon() {
  const a = vie.entites.find((x) => x.espece);
  if (!a || !papillonsRestants(E)) return dire(E.nature.visiteurs.length ? 'Vous avez vu le papillon du jour. Un autre passera peut-être demain matin !' : 'Pas de papillon ce matin. Plantez des fleurs : elles les attirent.');
  const c = centreCase(E.iles[a.n], a.n, 0, 0);
  deselectionner();
  E.active = a.n;
  volerVers({ x: c.x + a.x - 0.5, y: c.y + a.y - 0.5, z: Math.max(cam.z, 64) }, 800);
  dire('Le voilà ! Touchez-le pour le regarder de près.');
}
/** Poser une décoration juste à côté d'un bâtiment (ce qu'un voisin a demandé). */
function decorerPres(type, bat) {
  for (let n = 0; n < ouvertes(); n++) for (const [k, c] of Object.entries(E.iles[n].cases)) {
    if (c.type !== bat) continue;
    const places = voisinsDe(...coord(k)).filter(([x, y]) => peutPoser(E.iles[n], x, y, type)), place = places.find((p) => !E.iles[n].cases[cle(...p)]) || places[0];
    if (place) return commencerPose('decorer', type, { n, cle: cle(...place) });
  }
  return ouvrirBoutique({ onglet: rayonDe(type), montrer: type });
}

async function action(id) {
  const sel = ui.selection;
  if (!sel) return;
  const { n, cle: k } = sel, ile = E.iles[n], [x, y] = coord(k), t = maintenant();
  if (id === 'dessus') return choisir(n, k, true);
  if (id === 'info') return fenetreInfo(n, k);
  if (id === 'teinte') return fenetreTeinte(n, k);
  if (id === 'recherche') return fenetreRecherche();
  if (id.startsWith('jouer:')) return allerJouer(id.split(':')[1]);
  if (id === 'boutique-pieces') return boutiquePieces();
  if (id === 'jardiner') return activites.jardiner();
  if (id === 'musee') return musee.ouvrir();
  if (id.startsWith('pecher:')) return activites.pecher(id.split(':')[1]);
  if (id === 'ameliorer') return fenetreAmelioration(n, k);
  if (id === 'ramasser') return recolter(n, k);
  if (id === 'tourner' || id === 'decaler') { // sans refermer les boutons : on recommence jusqu'à ce que ce soit joli
    if (!(id === 'tourner' ? tourner : decaler)(ile, k)) return;
    sauver();
    son.touche();
    vibrer(6);
    rendu.pop(n, k, 'choisi', temps);
    vie.peupler(E);
    return;
  }
  if (id === 'deplacer') return commencerDeplacement(n, k);
  if (id === 'retirer') return retirerCase(n, k);
  if (id === 'construire-ici') return ouvrirBoutique({ n, cle: k, onglet: { eau: 'batiments', etang: 'decors' }[terrainDe(ile, x, y)] || null });
  if (id === 'finir') {
    const prix = prixFinir(ile, x, y, t);
    if (!(await confirmer(`Finir tout de suite ?`, `Cela coûte ${pluriel(prix, 'étoile')}.`, `Finir (${prix} ★)`))) return;
    const r = finir(E, n, x, y, payerEtoiles, maintenant());
    if (!r.ok) return dire(direManque(r.manque));
    sauver();
    await tic();
    return;
  }
  if (id.startsWith('amenager:')) {
    const a = id.split(':')[1];
    const r = amenager(E, n, x, y, a, solde(), payerEtoiles, t);
    if (!r.ok) return dire(r.manque ? direManque(r.manque) : 'Ce n’est pas possible ici.');
    sauver();
    rendu.pop(n, k, 'pose', temps);
    const c = centreCase(ile, n, x, y);
    rendu.gerbe(c.x, c.y, ['abattre', 'planter', 'debroussailler'].includes(a) ? 'feuilles' : ['casser', 'cailloux'].includes(a) ? 'cailloux' : 'poussiere', temps);
    son[['abattre', 'planter', 'debroussailler'].includes(a) ? 'feuilles' : ['creuser', 'combler'].includes(a) ? 'eau' : 'cailloux']();
    vibrer(12);
    dire(`${AMENAGEMENTS[a].nom} : c’est parti, prêt dans ${duree(AMENAGEMENTS[a].minutes * MINUTE)}. Les habitants s’en occupent.`);
    vie.peupler(E);
    majHud();
    majActions();
  }
}

// ---------- Ramasser ----------

/** Des icônes de ressource volent d'un point du monde vers leur compteur, en haut à droite. */
function voler(depart, res, q) {
  if (scene) for (let i = 0; i < Math.min(q, 6); i++) son.recolte(res, i);
  if (reduit() || !scene) return Promise.resolve();
  montrerReserve(res); // elle est rangée : on la montre avant de viser
  const cible = res === 'savoir' ? $('#ile-carnet .rose', scene) : $(`.hud [data-res="${res}"] .capsule-ic`, scene);
  if (!cible) return Promise.resolve();
  const a = versEcran(cam, depart.x, depart.y), b = posScene(cible);
  const couche = $('.hud', scene), vols = [];
  for (let i = 0; i < Math.min(q, 6); i++) {
    const el = document.createElement('span');
    el.className = 'vol';
    el.innerHTML = icone(res, 30);
    el.style.left = `${a.x - 15}px`;
    el.style.top = `${a.y - 15}px`;
    couche.append(el);
    const ecart = (Math.random() - 0.5) * 60;
    vols.push(el.animate([
      { transform: 'translate(0, 0) scale(.5)', opacity: 0 },
      { transform: `translate(${ecart}px, -50px) scale(1.25)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(.8)`, opacity: 1 },
    ], { duration: 820, delay: i * 80, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'backwards' }).finished.then(() => el.remove(), () => el.remove()));
  }
  return Promise.all(vols).then(() => {
    cible.closest('button')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 260 });
  });
}

async function recolter(n, k) {
  const ile = E.iles[n], [x, y] = coord(k);
  const { res, n: q } = ramasser(E, n, x, y, maintenant());
  if (!q) return;
  if (res === 'pieces') ajouterPieces(q, 'atelier');
  if (res === 'etoiles') ajouterEtoiles(q, 'maison de jeux');
  sauver();
  vibrer(10);
  const c = centreCase(ile, n, x, y);
  rendu.texte(c.x, c.y - 0.6, `+${quantite(q, res)}`, temps);
  rendu.gerbe(c.x, c.y - 0.4, 'etoiles', temps);
  await voler(c, res, q);
  majHud();
  majActions();
}

async function toutRecolter() {
  fermerGuide();
  const t = maintenant(), envols = [];
  for (let n = 0; n < ouvertes(); n++) {
    const ile = E.iles[n];
    for (const k of Object.keys(ile.cases)) {
      const q = stock(ile, ...coord(k), t);
      if (q) envols.push([centreCase(ile, n, ...coord(k)), BATIMENTS[ile.cases[k].type].prod.res, q]);
    }
  }
  const total = toutRamasser(E, t);
  if (!Object.keys(total).length) return;
  if (total.pieces) ajouterPieces(total.pieces, 'atelier');
  if (total.etoiles) ajouterEtoiles(total.etoiles, 'maisons de jeux');
  sauver();
  vibrer(15);
  dire(`Récolte : ${Object.entries(total).map(([r, q]) => `+${quantite(q, r)}`).join(', ')} !`);
  Object.keys(total).forEach(montrerReserve); // toutes d'abord : chacune garde sa place pendant le vol
  for (const [c, , q] of envols) rendu.texte(c.x, c.y - 0.6, `+${q}`, temps);
  await Promise.all(envols.slice(0, 8).map(([c, r, q], i) => new Promise((ok) => setTimeout(ok, i * 110)).then(() => voler(c, r, q))));
  majHud();
  majActions();
}

async function ouvrirBouteille() {
  const tresor = E.tresor;
  if (!tresor) return;
  const ile = E.iles[tresor.n], [x, y] = coord(tresor.cle), c = centreCase(ile, tresor.n, x, y);
  const gain = ramasserTresor(E, maintenant());
  if (gain.etoiles) ajouterEtoiles(gain.etoiles, 'bouteille');
  sauver();
  son.eau();
  vibrer(25);
  rendu.gerbe(c.x, c.y, 'eau', temps);
  rendu.gerbe(c.x, c.y - 0.3, 'etoiles', temps);
  const texte = Object.entries(gain).map(([r, q]) => `+${q} ${r === 'etoiles' ? '★' : NOMS_RESSOURCES[r]}`).join(', ');
  const messages = ['« Bonne journée à vous ! »', '« Un petit cadeau de la mer. »', '« Votre île est magnifique ! »', '« Pensée du jour : prenez votre temps. »', '« Avec l’amitié d’un vieux marin. »'];
  dire(`Dans la bouteille : <b>${texte}</b><br><small>${messages[Math.floor(Math.random() * messages.length)]}</small>`, 6000);
  await Promise.all(Object.entries(gain).map(([r, q]) => voler(c, r, q)));
  majHud();
}

// ---------- Poser une construction (le fantôme) ----------

function gainsPour(n, type) {
  const ile = E.iles[n], gains = new Map();
  for (let y = ile.ext.y0 - 1; y <= ile.ext.y1 + 1; y++) for (let x = ile.ext.x0 - 1; x <= ile.ext.x1 + 1; x++) {
    const g = apercu(ile, x, y, type);
    if (g !== null) gains.set(cle(x, y), g);
  }
  return gains;
}
function gainsDeplacement(n, de) {
  const ile = E.iles[n], gains = new Map();
  for (let y = ile.ext.y0 - 1; y <= ile.ext.y1 + 1; y++) for (let x = ile.ext.x0 - 1; x <= ile.ext.x1 + 1; x++) {
    const g = apercuDeplacement(ile, de, x, y);
    if (g !== null) gains.set(cle(x, y), g);
  }
  return gains;
}
/** Chemins, haies, rails… : la case qui prolonge ce qui est déjà posé, bout à bout, plutôt que des morceaux épars. */
function prolonge(ile, k, type) {
  const genre = DECORS[type]?.raccord, [x, y] = coord(k), lie = ([a, b]) => DECORS[ile.cases[cle(a, b)]?.type]?.raccord === genre || (genre === 'sol' && Boolean(alleeEn(ile, cle(a, b))));
  if (!genre) return 0;
  const liens = voisinsDe(x, y).filter(lie);
  if (liens.length !== 1) return liens.length ? 4 : 0;
  const [[a, b]] = liens;
  return 24 + (lie([2 * a - x, 2 * b - y]) ? 3 : 0) - (voisinsDe(a, b).filter(lie).length > 1 ? 8 : 0);
}
/** La meilleure case : la plus belle (ou celle qui prolonge le chemin), puis la plus proche du centre de l'écran. */
function meilleureDe(n, gains, preferee = null, type = null) {
  if (preferee && gains.has(preferee)) return preferee;
  const centre = versMonde(cam, cam.l / 2, cam.h / 2), ile = E.iles[n];
  let mieux = null, score = -Infinity;
  for (const [k, g] of gains) {
    const c = centreCase(ile, n, ...coord(k));
    const s = (g + prolonge(ile, k, type)) * 10 - Math.hypot(c.x - centre.x, c.y - centre.y) + (!ile.cases[k] ? 0 : BORDURES.includes(type) ? 60 : -200); // sur un chemin : une bordure y va d'abord, le reste en dernier
    if (s > score) { score = s; mieux = k; }
  }
  return mieux;
}

/** Le décor qu'on pose, tel qu'il sera sur cette case : relié à ses voisins, ou rangé au bord du chemin. */
function imagePose(p) {
  if (!DECORS[p.type] || !p.gains.has(p.cle)) return p.image;
  const vue = `${p.cle}|${p.sens}`;
  if (p.vue !== vue) {
    const ile = E.iles[p.n], [x, y] = coord(p.cle);
    p.vue = vue;
    p.imageVue = alEssai(ile, p.cle, { type: p.type, niveau: 1, chantier: null, sens: p.sens, cale: ile.cases[p.de]?.cale, sous: p.cle === p.de ? ile.cases[p.de].sous : alleeEn(ile, p.cle) || undefined }, () => imageCase(ile, x, y, maintenant()));
  }
  return p.imageVue;
}

function entrerModePose(pose) {
  fermerGuide();
  ui.mode = pose.genre === 'deplacer' ? 'deplacer' : 'poser';
  ui.pose = pose;
  ui.selection = null;
  majActions();
  scene.classList.add('en-pose');
  laisserArriver();
  const nom = pose.genre === 'deplacer' ? `Déplacer : ${nomDe(pose.type)}` : nomDe(pose.type);
  $('#ile-bandeau', scene).innerHTML = `<b>${nom}</b><span>touchez une case entourée</span>`;
  $('#ile-bandeau', scene).hidden = false;
  $('#ile-valider', scene).hidden = false;
  majValider();
  volerVers(cameraPourIle(pose.n));
  ouvrirCouche();
}
function sortirModePose(dejaRetire = false) {
  if (ui.mode !== 'poser' && ui.mode !== 'deplacer') return;
  if (!dejaRetire) fermerCouche();
  ui.mode = 'libre';
  ui.pose = null;
  scene.classList.remove('en-pose');
  $('#ile-bandeau', scene).hidden = true;
  $('#ile-valider', scene).hidden = true;
  if (ui.aAnnoncer) setTimeout(annoncerAttente, 500);
  else if (!dejaRetire) setTimeout(() => { if (scene) suivreRose(); }, 1200);
}
/** Ce qui s'est débloqué pendant la pose s'annonce une fois le geste fini. */
async function annoncerAttente() {
  if (!scene || !ui.aAnnoncer || ui.mode !== 'libre' || ui.fenetre || ui.visite) return; // sinon, au prochain battement (tic)
  await annoncerDeblocages(ui.aAnnoncer);
  if (scene) suivreRose();
}
function majValider() {
  $('#ile-tourner', scene).hidden = !(ui.pose && peutTourner(ui.pose.type));
  const ok = ui.mode === 'agrandir' ? Boolean(ui.agrandirChoix) : ui.pose && ui.pose.gains.has(ui.pose.cle);
  $('#ile-ok', scene).disabled = !ok;
}

async function commencerPose(genre, type, cible = null) {
  if (!estDebloque(E, type)) return dire(`Pas encore : ${condition(type)}.`);
  const verrou = genre === 'construire' && verrouNiveau(E, type, 1);
  if (verrou) return dire(texteVerrou(verrou));
  const cout = coutDe(genre, type);
  if (!peutPayer(E, solde(), cout)) {
    return dire(direManque(manque(E, solde(), cout)));
  }
  if (BATIMENTS[type]?.unique && dejaConstruit(E, type)) return dire(`« ${nomDe(type)} » est déjà sur l’île : il n’y en a qu’un.`);
  if (genre === 'construire' && !batisseursLibres(E)) return fenetreBatisseurs(true);
  // l'île visée : celle de la case touchée, sinon celle qu'on regarde ; s'il n'y a plus de place, une autre île ouverte
  let n = cible?.n ?? E.active;
  let gains = gainsPour(n, type);
  if (!gains.size) {
    for (let m = 0; m < ouvertes() && !gains.size; m++) { gains = gainsPour(m, type); if (gains.size) n = m; }
  }
  if (!gains.size && type === 'barriere') return dire('Il faut d’abord un chemin : la barrière se pose sur ses bords.');
  if (!gains.size) return DECORS[type]?.sur ? dire('Il faut d’abord un étang : touchez une case d’herbe, puis « Creuser ».') : plusDePlace(BATIMENTS[type]?.cote);
  const meilleur = Math.max(...gains.values());
  entrerModePose({ genre, type, n, gains, meilleur, cle: meilleureDe(n, gains, cible?.cle, type), image: imageType(type) });
}

/** Tout est occupé : on dit comment faire de la place, avec le bouton qui y mène. */
async function plusDePlace(cote) {
  const r = await fenetre({
    titre: 'Il n’y a plus de place', large: 'moyen',
    corps: `<p>${cote ? 'Le port se construit au bord de l’île, et le rivage est complet.' : 'Toutes les cases sont prises.'} Vous pouvez :</p>
      <ul class="astuces"><li><b>agrandir l’île</b>, case par case ;</li><li>toucher une forêt, un rocher ou un étang, pour <b>libérer sa case</b> ;</li><li>toucher une décoration, puis <b>« Retirer »</b> : son prix vous est rendu.</li></ul>`,
    boutons: [{ id: 'fermer', texte: 'D’accord' }, { id: 'agrandir', texte: 'Agrandir l’île', classe: 'vert' }],
  });
  if (r === 'agrandir' && scene) commencerAgrandir();
}

function commencerDeplacement(n, k) {
  const c = E.iles[n].cases[k];
  const gains = gainsDeplacement(n, k);
  if (c.type === 'barriere' && gains.size < 2) return dire('Il faut d’abord un chemin libre : la barrière se pose sur ses bords.');
  const img = imageCase(E.iles[n], ...coord(k), maintenant());
  entrerModePose({ genre: 'deplacer', type: c.type, n, de: k, sens: MODELES.includes(c.type) ? vueDe(E.iles[n], ...coord(k)) : c.sens, /* un sapin déplacé garde ses boules */ gains, meilleur: Math.max(...gains.values()), cle: k, image: img });
}

function toucherEnPose(sous) {
  const p = ui.pose;
  if (!sous) return;
  if (sous.n !== p.n) {
    if (p.genre === 'deplacer') return dire('On déplace sur la même île.');
    const gains = gainsPour(sous.n, p.type);
    if (!gains.size) return dire('Plus de place sur cette île.');
    Object.assign(p, { n: sous.n, gains, meilleur: Math.max(...gains.values()), cle: meilleureDe(sous.n, gains, sous.cle, p.type) });
    E.active = sous.n;
    majRuban();
    return majValider();
  }
  if (sous.cle === p.cle && p.gains.has(p.cle)) return confirmerPose();
  if (!p.gains.has(sous.cle)) { dire('Choisissez une case entourée de pointillés.', 2500); return; }
  p.cle = sous.cle;
  vibrer(6);
  majValider();
}

/** Pendant la pose : un quart de tour, sous les yeux. */
function tournerPose() {
  const p = ui.pose;
  if (!p || !peutTourner(p.type)) return;
  const ile = E.iles[p.n], [x, y] = coord(p.cle), libre = p.gains.has(p.cle);
  const la = p.sens ?? (libre ? alEssai(ile, p.cle, { type: p.type, niveau: 1, sous: alleeEn(ile, p.cle) || undefined }, () => vueDe(ile, x, y)) : 0);
  p.sens = (la + 1) % VUES[p.type].length;
  son.touche();
  vibrer(6);
}
/** La vue choisie pendant la pose reste à la décoration. */
const garderSens = (p) => { if (p.sens !== undefined) E.iles[p.n].cases[p.cle].sens = p.sens; };

async function confirmerPose() {
  const p = ui.pose;
  if (!p || !p.gains.has(p.cle)) return;
  const [x, y] = coord(p.cle), t = maintenant(), ile = E.iles[p.n], c = centreCase(ile, p.n, x, y);
  const avant = deblocages();
  if (p.genre === 'deplacer') {
    const r = deplacer(E, p.n, p.de, x, y);
    if (!r.ok) return;
    garderSens(p);
    sauver();
    sortirModePose();
    rendu.pop(p.n, p.cle, 'pose', temps);
    rendu.gerbe(c.x, c.y + 0.3, 'poussiere', temps);
    son.poser();
    if (r.gain) rendu.texte(c.x, c.y - 0.6, `${r.gain > 0 ? '+' : '−'}${Math.abs(r.gain)} beauté`, temps, r.gain > 0 ? '#ffe066' : '#ffffff');
    vibrer(15);
    vie.peupler(E);
    majHud();
    choisir(p.n, p.cle, true);
    await annoncerDeblocages(avant);
    suivreRose();
    return;
  }
  const r = p.genre === 'construire'
    ? construire(E, p.n, x, y, p.type, solde(), payerEtoiles, t)
    : decorer(E, p.n, x, y, p.type, solde(), payerEtoiles);
  if (!r.ok) {
    sortirModePose();
    if (r.raison === 'batisseurs') return fenetreBatisseurs(true);
    return dire(r.manque ? direManque(r.manque) : 'Ce n’est pas possible ici.');
  }
  if (p.genre === 'decorer') garderSens(p);
  sauver();
  son.poser();
  if (p.genre === 'construire') setTimeout(() => { if (scene) son.marteau(); }, 260); else son.montee(8);
  vibrer(18);
  rendu.pop(p.n, p.cle, 'pose', temps);
  rendu.gerbe(c.x, c.y + 0.3, 'poussiere', temps);
  if (p.genre === 'decorer') {
    rendu.gerbe(c.x, c.y - 0.2, 'etoiles', temps);
    rendu.texte(c.x, c.y - 0.6, `+${r.gain} beauté`, temps, '#ffe066');
    // un chemin, une haie… : on garde le morceau suivant en main. Une décoration se pose une par une.
    const gains = seSuivent(p.type) ? gainsPour(p.n, p.type) : new Map();
    if (gains.size && estDebloque(E, p.type) && peutPayer(E, solde(), coutDe('decorer', p.type))) {
      Object.assign(p, { gains, meilleur: Math.max(...gains.values()), cle: meilleureDe(p.n, gains, null, p.type) });
      majValider();
      $('#ile-bandeau span', scene).textContent = 'la croix pour finir';
    } else {
      sortirModePose();
      dire(`+${r.gain} de beauté !`);
    }
  } else {
    sortirModePose();
    dire(`Le chantier commence : prêt dans ${duree(dureeChantier(p.type, 1, E))}. Un bâtisseur s’en occupe.`);
  }
  vie.peupler(E);
  majHud();
  await annoncerDeblocages(avant);
  setTimeout(() => { if (scene) suivreRose(); }, 1500);
}

// ---------- Agrandir l'île, case par case ----------

function bandeauAgrandir() {
  const ile = E.iles[ui.agrandir];
  $('#ile-bandeau', scene).innerHTML = `<b>Agrandir l’île</b><span>touchez une case marquée <b class="plus">+</b></span><span class="bandeau-prix">la case : ${coutHtml(coutCase(ile), 18)}</span>`;
}
function commencerAgrandir() {
  fermerGuide();
  ui.mode = 'agrandir';
  ui.agrandir = E.active;
  ui.agrandirChoix = null;
  ui.selection = null;
  majActions();
  scene.classList.add('en-pose');
  bandeauAgrandir();
  $('#ile-bandeau', scene).hidden = false;
  $('#ile-terminer', scene).hidden = false;
  volerVers(cameraPourIle(E.active, 1.4, CADRE_AGRANDIR));
  ouvrirCouche();
}
function finirAgrandir(dejaRetire = false) {
  if (ui.mode !== 'agrandir') return;
  if (!dejaRetire) fermerCouche();
  ui.mode = 'libre';
  ui.agrandir = null;
  ui.agrandirChoix = null;
  scene.classList.remove('en-pose');
  $('#ile-bandeau', scene).hidden = true;
  $('#ile-terminer', scene).hidden = true;
  $('#ile-valider', scene).hidden = true;
  if (ui.aAnnoncer) setTimeout(annoncerAttente, 500);
}
/** Une case à vendre : on la choisit (elle s'éclaire, avec son prix), puis on confirme avec ✓ ou en la touchant encore. */
function toucherEnAgrandissant(sous) {
  if (sous && sous.n !== ui.agrandir && sous.n < ouvertes()) {
    ui.agrandir = sous.n;
    ui.agrandirChoix = null;
    E.active = sous.n;
    majRuban();
    bandeauAgrandir();
    $('#ile-valider', scene).hidden = true;
  }
  if (!sous || !peutAcheter(E.iles[sous.n], ...coord(sous.cle))) {
    ui.agrandirChoix = null;
    $('#ile-valider', scene).hidden = true;
    return dire('Touchez une case d’eau marquée d’un +, au bord de l’île.', 2500);
  }
  if (ui.agrandirChoix === sous.cle) return acheter();
  ui.agrandirChoix = sous.cle;
  vibrer(6);
  $('#ile-valider', scene).hidden = false;
  majValider();
}
async function acheter() {
  const n = ui.agrandir, k = ui.agrandirChoix;
  if (n === null || !k) return;
  const ile = E.iles[n], [x, y] = coord(k), cout = coutCase(ile);
  const avant = deblocages(), place = origine(ile, n);
  const r = acheterCase(E, n, x, y, solde(), payerEtoiles);
  if (!r.ok) {
    return dire(r.manque ? direManque(r.manque) : 'Cette case ne peut pas être achetée.');
  }
  // si l'archipel s'écarte pour lui faire de la place, on suit l'île : rien ne bouge sous le doigt
  disposer(E);
  const ici = origine(ile, n);
  cam = { ...cam, x: cam.x + ici.ox - place.ox, y: cam.y + ici.oy - place.oy };
  sauver();
  son.eau();
  son.poser();
  vibrer(25);
  ui.agrandirChoix = null;
  $('#ile-valider', scene).hidden = true;
  rendu.pop(n, k, 'terre', temps);
  const c = centreCase(ile, n, x, y);
  rendu.gerbe(c.x, c.y, 'eau', temps);
  rendu.texte(c.x, c.y - 0.6, `−${cout.etoiles}★ −${cout.pierre} pierre`, temps);
  vie.peupler(E);
  majHud();
  bandeauAgrandir();
  dire('Une case de plus : l’île grandit !', 2500);
  await annoncerDeblocages(avant);
}

// ---------- Retirer ----------

async function retirerCase(n, k) {
  const c = E.iles[n].cases[k], def = BATIMENTS[c.type] || DECORS[c.type];
  if (!(await confirmer(`Retirer « ${def.nom} » ?`, estCadeau(c.type) ? 'Votre cadeau sera rangé : vous pourrez le reposer quand vous voulez.' : 'Vous récupérez tout ce qu’il a coûté.', 'Oui, retirer', 'rouge'))) return;
  const ile = E.iles[n], [x, y] = coord(k), centre = centreCase(ile, n, x, y);
  const rendu2 = retirer(E, n, x, y);
  if (rendu2?.etoiles) ajouterEtoiles(rendu2.etoiles, 'remboursement');
  sauver();
  son.poser();
  rendu.gerbe(centre.x, centre.y, 'poussiere', temps);
  rendu.pop(n, k, 'pose', temps);
  deselectionner();
  vie.peupler(E);
  majHud();
  dire(estCadeau(c.type) ? 'C’est rangé ! Vous le retrouverez dans « Construire », « Décorations ».' : 'C’est retiré : tout vous a été rendu.');
}

// ---------- Le bouton Retour du téléphone ferme d'abord ce qui est ouvert ----------
// Chaque fenêtre (et chaque pose) ajoute une étape à l'historique, sans changer l'adresse : « Retour » la referme
// au lieu de quitter l'île. Quand on la ferme soi-même, on retire l'étape (et l'on ignore le « popstate » qui suit).
let couches = 0, popIgnores = 0, apresRetour = [];
function ouvrirCouche() {
  couches++;
  const ajouter = () => history.pushState({ ile: true }, '');
  // une fermeture est encore en route (history.back() n'agit pas tout de suite) : on ajoute l'étape après elle,
  // sinon le retour en attente l'emporterait et une fermeture suivante ferait quitter l'île
  if (popIgnores) {
    const i = apresRetour.length - 1, avant = apresRetour[i];
    apresRetour[i] = () => { avant?.(); ajouter(); };
  } else ajouter();
}
function fermerCouche(ensuite = null) {
  if (couches <= 0) { ensuite?.(); return; }
  couches--;
  popIgnores++;
  apresRetour.push(ensuite);
  history.back();
}
function surRetour() {
  if (popIgnores) { popIgnores--; apresRetour.shift()?.(); return; }
  if (couches <= 0 || !scene) return; // une vraie navigation : app.js s'en occupe (changement d'adresse)
  couches--;
  if (ui.fenetre) ui.fermerFenetre?.('', { dejaRetire: true });
  else if (ui.mode === 'poser' || ui.mode === 'deplacer') sortirModePose(true);
  else if (ui.mode === 'agrandir') finirAgrandir(true);
}

// ---------- Fenêtres ----------

/**
 * Une fenêtre dans la scène (elle tourne avec elle).
 * @returns {Promise<string>} l'identifiant du bouton touché ('' si fermée)
 */
function fenetre({ titre, corps, boutons = [], classe = '', large = false, entete = '' }) {
  const fond = $('#ile-fenetre', scene);
  ui.fermerFenetre?.(''); // jamais deux fenêtres à la fois
  return new Promise((ok) => {
    ui.fenetre = true;
    fond.hidden = false;
    laisserArriver();
    fond.className = `ile-fenetre ${large === true ? 'large' : large ? `large-${large}` : ''}`;
    fond.innerHTML = `
      <div class="panneau ${classe}" role="dialog" aria-modal="true" aria-labelledby="ile-fen-titre">
        <header><h3 id="ile-fen-titre">${titre}</h3>${entete}<button class="fermer" data-r="" aria-label="Fermer">${ICONE.croix}</button></header>
        <div class="panneau-corps">${typo(corps)}</div>
        ${boutons.length ? `<footer>${boutons.map((b) => `<button class="gros ${b.classe || 'gris'}" data-r="${b.id}" ${b.desactive ? 'disabled' : ''}>${b.texte}</button>`).join('')}</footer>` : ''}
      </div>`;
    const panneau = fond.firstElementChild;
    if (!reduit()) panneau.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    if (/\bnouveau\b/.test(classe)) son.nouveau();
    ouvrirCouche();
    const fermer = (r, { dejaRetire = false, ensuite = null } = {}) => {
      if (dejaRetire) ensuite?.(); else fermerCouche(ensuite);
      fond.removeEventListener('click', clic);
      ui.fermerFenetre = null;
      ui.fenetre = false;
      fond.hidden = true;
      fond.innerHTML = '';
      ok(r);
    };
    const clic = (e) => {
      const b = e.target.closest('[data-r]');
      if (b && !b.disabled) return fermer(b.dataset.r);
      if (e.target === fond) fermer('');
      // les autres boutons (cartes de la boutique…) sont gérés par qui a ouvert la fenêtre
    };
    fond.addEventListener('click', clic);
    ui.fermerFenetre = fermer;
    (panneau.querySelector('footer .vert') || panneau.querySelector('footer button') || panneau.querySelector('.fermer'))?.focus({ preventScroll: true });
  });
}
const confirmer = async (titre, texte, oui, couleur = 'vert') => (await fenetre({ titre, corps: `<p>${texte}</p>`, boutons: [{ id: 'non', texte: 'Non' }, { id: 'oui', texte: oui, classe: couleur }] })) === 'oui';

function fenetreInfo(n, k) {
  const ile = E.iles[n], [x, y] = coord(k), c = ile.cases[k], t = maintenant();
  const bat = BATIMENTS[c.type], def = bat || DECORS[c.type];
  const lignes = [];
  lignes.push(`<li><span>Beauté rapportée</span><b>${pointsCase(ile, x, y)}</b></li>`);
  if (bat) {
    lignes.push(`<li><span>Niveau</span><b>${c.niveau} sur ${niveauMax(c.type)}</b></li>`);
    if (bat.jeu && c.niveau < niveauMax(c.type)) { const v = verrouNiveau(E, c.type, c.niveau + 1); if (v?.jeu) lignes.push(`<li><span>Pour l’agrandir</span><b>${v.faites} sur ${v.victoires} parties gagnées</b></li>`); }
    if (bat.habitants && c.niveau) lignes.push(`<li><span>Habitants</span><b>${bat.habitants * c.niveau}</b></li>`);
    if (bat.prod && c.niveau) {
      lignes.push(`<li><span>Production</span><b>${quantite(1, bat.prod.res)} toutes les ${duree(periode(c, ile))}</b></li><li><span>Réserve</span><b>${stock(ile, x, y, t)} sur ${plafond(c, ile)}</b></li>`);
    }
    if (c.chantier) lignes.push(`<li><span>${c.niveau === 0 ? 'Construction' : `Vers le niveau ${c.chantier.vers}`}</span><b>encore ${duree(c.chantier.fin - t)}</b></li>`);
  }
  const aime = Object.entries(def.aime || {});
  const voisins = voisinsDe(x, y).map(([vx, vy]) => { const v = ile.cases[cle(vx, vy)]; return v && v.niveau > 0 ? v.type : terrainDe(ile, vx, vy); });
  const nomAime = (k2) => (BATIMENTS[k2] || DECORS[k2])?.nom || { foret: 'Forêt', montagne: 'Rochers', etang: 'Étang', herbe: 'Herbe' }[k2] || k2;
  const imgAime = (k2) => (BATIMENTS[k2] || DECORS[k2] ? imageHtml(imageType(k2), 36) : imageHtml(imageCase({ cases: {}, travaux: {}, terre: { '0,0': 1 }, terrain: { '0,0': k2 }, ext: { x0: 0, y0: 0, x1: 0, y1: 0 } }, 0, 0, t), 36));
  fenetre({
    titre: def.nom,
    large: 'moyen',
    corps: `<div class="deux-colonnes"><div class="gauche fiche-tete">${imageHtml(imageCase(ile, x, y, t), 96)}<p class="fiche-desc">${def.desc}.</p></div><div>
      <ul class="fiche-lignes">${lignes.join('')}</ul>
      ${aime.length ? `<p class="fiche-sous">Aime avoir à côté (chaque voisin rapporte de la beauté) :</p>
      <ul class="aime">${aime.map(([k2, v]) => `<li class="${voisins.includes(k2) ? 'ok' : ''}">${imgAime(k2)}<span>${nomAime(k2)}</span><b>+${v}</b></li>`).join('')}</ul>` : ''}</div></div>`,
    boutons: [{ id: 'ok', texte: 'Fermer', classe: 'bleu' }],
  });
}

async function fenetreAmelioration(n, k) {
  const ile = E.iles[n], [x, y] = coord(k), c = ile.cases[k], bat = BATIMENTS[c.type];
  const vers = c.niveau + 1, cout = bat.cout[c.niveau], savants = c.type === 'academie';
  const lignes = [`<li><span>Beauté de base</span><b>${bat.base * c.niveau} <i>→</i> <em>${bat.base * vers}</em></b></li>`];
  if (bat.habitants) lignes.push(`<li><span>Habitants</span><b>${bat.habitants * c.niveau} <i>→</i> <em>${bat.habitants * vers}</em></b></li>`);
  if (bat.prod) {
    lignes.push(`<li><span>Production</span><b>${quantite(1, bat.prod.res)} / ${duree(periode(c, ile))} <i>→</i> <em>${duree(periode({ ...c, niveau: vers }, ile))}</em></b></li>`);
    lignes.push(`<li><span>Réserve</span><b>${plafond(c, ile)} <i>→</i> <em>${plafond({ ...c, niveau: vers }, ile)}</em></b></li>`);
  }
  lignes.push(`<li><span>Durée des travaux</span><b>${duree(dureeChantier(c.type, vers, E))}</b></li>`);
  const verrou = verrouNiveau(E, c.type, vers);
  const payable = !verrou && peutPayer(E, solde(), cout), libres = batisseursLibres(E);
  const r = await fenetre({
    titre: savants ? `Vers ${minuscule(ERES[vers].titre)}` : `Améliorer : ${bat.nom}`,
    large: 'moyen',
    corps: `<div class="deux-colonnes"><div class="gauche"><div class="evolution">
        <figure>${imageHtml(imageType(c.type, c.niveau, c.teinte), 88)}<figcaption>${savants ? ERES[c.niveau].nom : `Niveau ${c.niveau}`}</figcaption></figure>
        <span class="evolution-fleche" aria-hidden="true">${ICONE.droite}</span>
        <figure class="suivant">${imageHtml(imageType(c.type, vers, c.teinte), 88)}<figcaption>${savants ? ERES[vers].nom : `Niveau ${vers}`}</figcaption></figure>
      </div><p class="prix-ligne">${coutHtml(cout, 26)}</p></div><div>
      <ul class="fiche-lignes">${lignes.join('')}</ul>
      ${verrou ? `<p class="alerte-texte">${texteVerrou(verrou)}</p>` : !payable ? `<p class="alerte-texte">${direManque(manque(E, solde(), cout))}</p>` : !libres ? '<p class="alerte-texte">Tous les bâtisseurs sont occupés.</p>' : ''}</div></div>`,
    boutons: [{ id: 'non', texte: 'Plus tard' }, verrou?.jeu ? { id: 'jouer', texte: `Jouer : ${JEUX_CAMPAGNE[verrou.jeu]}`, classe: 'jaune' } : verrou?.ere ? { id: 'recherche', texte: 'Les découvertes', classe: 'bleu' } : verrou ? { id: 'carnet', texte: 'Voir le carnet', classe: 'orange' } : !payable || libres ? { id: 'oui', texte: savants ? 'Changer d’ère' : 'Améliorer', classe: 'vert', desactive: !payable } : { id: 'batisseurs', texte: 'Bâtisseurs', classe: 'orange' }],
  });
  if (r === 'batisseurs') return fenetreBatisseurs(true);
  if (r === 'jouer') return allerJouer(verrou.jeu);
  if (r === 'carnet') return rose.carnet();
  if (r === 'recherche') return fenetreRecherche();
  if (r !== 'oui') return;
  const res = ameliorer(E, n, x, y, solde(), payerEtoiles, maintenant());
  if (!res.ok) return res.raison === 'batisseurs' ? fenetreBatisseurs(true) : dire(res.manque ? direManque(res.manque) : 'Pas possible pour l’instant.');
  sauver();
  son.marteau();
  vibrer(18);
  const centre = centreCase(ile, n, x, y);
  rendu.pop(n, k, 'fini', temps);
  rendu.gerbe(centre.x, centre.y, 'poussiere', temps);
  dire(`Les travaux commencent : niveau ${vers} dans ${duree(c.chantier.fin - maintenant())}.`);
  vie.peupler(E);
  majHud();
  majActions();
}

async function fenetreBatisseurs(occupes = false) {
  const t = maintenant(), liste = chantiers(E), prix = prixBatisseur(E);
  const lignes = liste.map((ch) => {
    const c = E.iles[ch.n].cases[ch.cle], [x, y] = coord(ch.cle);
    const p = prixFinir(E.iles[ch.n], x, y, t);
    return `<li>${imageHtml(imageType(c.type, Math.max(1, c.chantier.vers)), 44)}<span class="mots"><b>${BATIMENTS[c.type].nom}</b><small>${c.niveau === 0 ? 'Construction' : `Niveau ${c.chantier.vers}`} · encore ${duree(ch.fin - t)}</small></span>
      <button class="petit-bouton bleu" data-voir="${ch.n}|${ch.cle}">Voir</button><button class="petit-bouton violet" data-finir="${ch.n}|${ch.cle}">${ICONE.eclair}${p} ★</button></li>`;
  });
  const fond = $('#ile-fenetre', scene);
  const surClic = async (e) => {
    const v = e.target.closest('[data-voir]'), f = e.target.closest('[data-finir]');
    if (!v && !f) return;
    const [n, k] = (v || f).dataset[v ? 'voir' : 'finir'].split('|');
    ui.fermerFenetre?.('');
    if (v) { choisir(Number(n), k); montrerCase(Number(n), k, Math.max(cam.z, 56)); return; }
    const [x, y] = coord(k);
    const r = finir(E, Number(n), x, y, payerEtoiles, maintenant());
    if (!r.ok) return dire(direManque(r.manque));
    sauver();
    await tic();
  };
  fond.addEventListener('click', surClic);
  const r = await fenetre({
    titre: 'Les bâtisseurs',
    corps: `${occupes ? '<p class="alerte-texte">Tous les bâtisseurs sont occupés. Attendez un peu, finissez un chantier, ou engagez-en un de plus.</p>' : ''}
      <p>${pluriel(batisseurs(E), 'bâtisseur')} sur l’île : chacun mène un chantier à la fois. Défricher, planter ou creuser ne les occupe pas.</p>
      ${lignes.length ? `<ul class="liste-chantiers">${lignes.join('')}</ul>` : '<p class="petit">Aucun chantier en cours : ils attendent vos ordres !</p>'}`,
    boutons: prix !== null ? [{ id: 'non', texte: 'Fermer' }, { id: 'engager', texte: `Engager un bâtisseur · ${prix} ★`, classe: 'vert', desactive: solde() < prix }] : [{ id: 'non', texte: 'Fermer', classe: 'bleu' }],
  });
  fond.removeEventListener('click', surClic);
  if (r === 'engager') {
    const res = engagerBatisseur(E, payerEtoiles);
    if (!res.ok) return dire(direManque(res.manque));
    sauver();
    majHud();
    vibrer(20);
    rendu.gerbe(cam.x, cam.y, 'confettis', temps);
    dire('Un nouveau bâtisseur arrive sur l’île !');
  }
}

const combienSurLIle = (type) => E.iles.reduce((s, ile) => s + Object.values(ile.cases).filter((c) => c.type === type || c.sous === type).length, 0);
/** Une petite case de la boutique (chemins et décorations) : l'image, le nom, la beauté, le prix. */
function article(type) {
  const def = DECORS[type], ouvert = estDebloque(E, type), nb = combienSurLIle(type), reste = cadeauxEnReserve(E, type);
  const prix = !ouvert ? `${ICONE.cadenas}<span>${condition(type).replace(' de l’île', '')}</span>` : estCadeau(type) ? `<b>${reste ? `${reste} à poser` : 'À l’essai'}</b>` : coutHtml(def.cout, 18);
  return `<button class="article ${ouvert ? '' : 'verrou'} ${estCadeau(type) ? 'de-fete' : ''} ${ouvert && !peutPayer(E, solde(), def.cout) ? 'cher' : ''}" data-genre="decorer" data-type="${type}" ${ouvert ? '' : 'aria-disabled="true"'}>
      <span class="article-image">${imageHtml(imageType(type), 58)}${nb ? `<i aria-label="${nb} sur l’île">×${nb}</i>` : ''}</span>
      <b>${def.nom}</b><small>Beauté +${def.beaute}</small><span class="article-prix">${prix}</span>
    </button>`;
}
const PROCHAINES = 10; // celles qu'on verra bientôt : pas toute la liste, ce serait décourageant
/** Le rayon des décorations : les nouvelles, puis par familles, et enfin les prochaines à débloquer. */
function rayonDecors(montrer) {
  const duJour = fetes.toutes().map((f) => f.id), niveau = niveauIle(E);
  const visible = (t) => (!DECORS[t].saison || DECORS[t].saison === saison()) // de saison seulement
    && (!estCadeau(t) || cadeauxEnReserve(E, t) || duJour.includes(DECORS[t].fete)); // un cadeau : gagné, ou à gagner en ce moment
  const toutes = FAMILLES.flatMap((f) => f.types).filter(visible), acquises = toutes.filter((t) => estDebloque(E, t));
  const neuve = (t) => (estCadeau(t) && cadeauxEnReserve(E, t)) || (DECORS[t].niveau <= niveau && DECORS[t].niveau > niveau - 3 && !combienSurLIle(t));
  const neuves = acquises.filter(neuve), reste = acquises.filter((t) => !neuves.includes(t));
  const quand = (t) => (DECORS[t].niveau ? DECORS[t].niveau / 10 : DECORS[t].chapitre || 1);
  const fermees = toutes.filter((t) => !acquises.includes(t)).sort((a, b) => quand(a) - quand(b));
  const bientot = fermees.filter((t, i) => i < PROCHAINES || t === montrer);
  const groupe = (nom, types) => (types.length ? `<h3>${nom}</h3>${types.map(article).join('')}` : '');
  return groupe('Nouvelles', neuves)
    + (reste.length > 14 ? FAMILLES.map((f) => groupe(f.nom, f.types.filter((t) => reste.includes(t)))).join('') : groupe('À poser', reste))
    + groupe('Bientôt', bientot);
}

/** Pendant le premier chapitre, « Construire » s'ouvre sur ce que Rose vient de demander. */
function etapeBoutique() {
  const type = rose.etape()?.type;
  return type ? { onglet: rayonDe(type), montrer: type } : null;
}
/** Une carte de la boutique (bâtiments, menus de l'île) : l'image à gauche, les mots à droite, et le prix en bas s'il y en a un. */
const carteBoutique = ({ attributs, classe = '', image, nom, infos = '', desc, prix = '' }) => `<button class="carte ${classe}" ${attributs}>
      <span class="carte-image">${image}</span>
      <span class="carte-mots"><b>${nom}</b>${infos ? `<small>${infos}</small>` : ''}<span>${desc}</span></span>${prix ? `<span class="carte-prix">${prix}</span>` : ''}
    </button>`;
/** Le rayon des bâtiments : ceux qu'on n'a pas encore, ceux qu'on peut refaire, les prochains ; et à la fin, ceux qui ne se bâtissent qu'une fois et sont déjà là. */
function rayonBatiments(montrer) {
  const carte = (type) => {
    const def = BATIMENTS[type], ouvert = estDebloque(E, type), cout = def.cout[0], nb = combienSurLIle(type), image = `${imageHtml(imageType(type), 64)}${nb && !def.unique ? `<i aria-label="${nb} sur l’île">×${nb}</i>` : ''}`;
    if (def.unique && nb) return carteBoutique({ attributs: `data-unique="${type}"`, classe: 'construit', image, nom: def.nom, desc: def.desc });
    return carteBoutique({
      attributs: `data-genre="construire" data-type="${type}" ${ouvert ? '' : 'aria-disabled="true"'}`, classe: !ouvert ? 'verrou' : peutPayer(E, solde(), cout) ? '' : 'cher', image, nom: def.nom,
      infos: `Beauté\u00a0${def.base}+ · ${duree(dureeChantier(type, 1, E)).replace(/ /g, '\u00a0')}`, desc: def.desc, prix: ouvert ? coutHtml(cout, 20) : `${ICONE.cadenas}<span>${condition(type)}</span>`,
    });
  };
  const ouverts = ORDRE_BATIMENTS.filter((t) => estDebloque(E, t)), faits = ouverts.filter((t) => BATIMENTS[t].unique && combienSurLIle(t));
  const neufs = ouverts.filter((t) => !combienSurLIle(t)), encore = ouverts.filter((t) => !neufs.includes(t) && !faits.includes(t));
  const quand = (t) => BATIMENTS[t].chapitre || 1;
  const fermes = ORDRE_BATIMENTS.filter((t) => !ouverts.includes(t)).sort((a, b) => quand(a) - quand(b)).filter((t, i) => i < PROCHAINES || t === montrer);
  const groupe = (nom, types) => (types.length ? `<h3>${nom}</h3>${types.map(carte).join('')}` : '');
  return groupe(encore.length ? 'Nouveaux' : 'À bâtir', neufs) + groupe('En bâtir d’autres', encore) + groupe('Bientôt', fermes) + groupe('Déjà sur l’île', faits);
}
/** Le rayon « L'île » : tout ce qui n'est pas à poser. */
function rayonIle() {
  const ile = E.iles[E.active], prix = prixBatisseur(E);
  const menu = (id, image, nom, desc, cout = '') => carteBoutique({ attributs: `data-special="${id}"`, classe: 'menu', image, nom, desc, prix: cout });
  return menu('journee', sprite(S.habitant(4, 0), 64), 'Ma journée', 'Le temps qu’il fait, les services des voisins, la pêche et le potager.')
    + menu('musee', sprite(S.nature.paonjour, 64), 'Mes collections', 'Poissons, papillons, fleurs… et vos tableaux du Puzzle.')
    + menu('agrandir', ICONE.agrandir, 'Agrandir l’île', 'Choisissez les cases d’eau qui deviennent de la terre, une à une, autant que vous voulez.', `${coutHtml(coutCase(ile), 20)}<small>la case</small>`)
    + menu('batisseurs', sprite(S.habitant(3, 3), 64), 'Bâtisseurs', `${batisseurs(E)} au travail. Chacun mène un chantier à la fois.`, prix !== null ? `${coutHtml({ etoiles: prix }, 20)}<small>le suivant</small>` : '<b>Au complet</b>')
    + menu('progression', `<span class="or">${ICONE.etoile}</span>`, 'Ce qui vous attend', 'Tout ce que la beauté de l’île va débloquer.')
    + menu('troc', tuile(T.bateaux[0], 64), 'Troc des bateaux', 'Échangez ce que vous avez en trop contre ce qui vous manque, ou contre des étoiles.')
    + menu('saison', sprite(S.decor[{ printemps: 'cerisier', ete: 'arbre', automne: 'automne', hiver: 'bonhomme' }[saison()]], 64), 'Saison et lumière', 'Suivre le calendrier, ou garder votre saison préférée.')
    + menu('fetes', sprite(S.decor[fetes.enCours()?.decors[0] || 'cadeaux'], 64), 'Les fêtes', 'Noël, Pâques, le 14 juillet… et leurs décorations à gagner.');
}

/** La boutique, par rayons : des cases, plusieurs par ligne, qui défilent toujours de haut en bas. */
async function ouvrirBoutique(cible = null) {
  const prevu = ui.boutique?.annonce || etapeBoutique();
  if (!cible?.onglet && prevu) cible = { ...cible, ...prevu };
  ui.boutique = { onglet: cible?.onglet || ui.boutique?.onglet || 'batiments', cible: cible?.cle ? cible : null, hauteurs: ui.boutique?.hauteurs || {} };
  let montrer = cible?.montrer;
  const RAYONS = { batiments: ['Bâtiments', rayonBatiments], chemins: ['Chemins', () => CHEMINS.map(article).join('')], decors: ['Décorations', rayonDecors], ile: ['L’île', rayonIle] };
  const dessiner = () => {
    const { onglet, hauteurs } = ui.boutique, corps = $('#ile-fenetre .panneau-corps', scene);
    corps.innerHTML = typo(`<div class="onglets" role="tablist">
        ${Object.entries(RAYONS).map(([id, [nom]]) => `<button role="tab" data-onglet="${id}" aria-selected="${id === onglet}">${nom}</button>`).join('')}
      </div>
      <div class="cases ${onglet === 'batiments' || onglet === 'ile' ? 'larges' : ''}">${RAYONS[onglet][1](montrer)}</div>`);
    const cases = $('.cases', corps), voulue = montrer && $(`[data-type="${montrer}"]`, cases), dans = (c) => c.offsetTop - cases.offsetTop;
    montrer = null;
    voulue?.classList.add('cherchee');
    cases.scrollTop = voulue ? dans(voulue) - (cases.clientHeight - voulue.offsetHeight) / 2 : hauteurs[onglet] || 0; // sinon, là où on l'avait laissé
    cases.addEventListener('scroll', () => { hauteurs[onglet] = cases.scrollTop; }, { passive: true });
    if (reduit()) return;
    // seules les cases visibles entrent en scène, l'une après l'autre
    [...cases.children].filter((c) => dans(c) + c.offsetHeight > cases.scrollTop && dans(c) < cases.scrollTop + cases.clientHeight)
      .forEach((c, i) => c.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: i * 14, easing: 'ease-out', fill: 'backwards' }));
  };
  const libres = batisseursLibres(E), bourse = [['etoiles', etoilesTexte()], ...RESSOURCES.map((r) => [r, modeDev() ? '∞' : E.ressources[r]])];
  const entete = `<div class="bourse">${bourse.map(([r, v]) => `<span>${icone(r, 24)}<b>${v}</b></span>`).join('')}<button data-special="batisseurs" class="${libres ? '' : 'occupes'}" aria-label="Bâtisseurs libres : ${libres} sur ${batisseurs(E)}">${sprite(S.habitant(3, 3), 26)}<b>${libres}/${batisseurs(E)}</b></button></div>`;
  const promesse = fenetre({ titre: 'Construire', corps: '', classe: 'boutique', large: true, entete });
  dessiner();
  const fond = $('#ile-fenetre', scene);
  const surClic = (e) => {
    const o = e.target.closest('[data-onglet]');
    if (o) { ui.boutique.onglet = o.dataset.onglet; return dessiner(); }
    const s = e.target.closest('[data-special]');
    if (s) { ui.fermerFenetre(''); ui.apresBoutique = s.dataset.special; return; }
    const unique = e.target.closest('[data-unique]');
    if (unique) return dire(`« ${nomDe(unique.dataset.unique)} » est déjà sur l’île : touchez-le pour l’améliorer.`);
    const carte = e.target.closest('.carte[data-type], .article[data-type]');
    if (!carte) return;
    const { genre, type } = carte.dataset;
    if (!estDebloque(E, type)) {
      carte.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 });
      return dire(`« ${nomDe(type)} » se débloque : ${condition(type).toLowerCase()}.`);
    }
    const cout = coutDe(genre, type);
    if (!peutPayer(E, solde(), cout)) {
      carte.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 });
      return dire(direManque(manque(E, solde(), cout)));
    }
    ui.fermerFenetre('');
    ui.apresBoutique = { genre, type };
  };
  fond.addEventListener('click', surClic);
  ui.apresBoutique = null;
  await promesse;
  fond.removeEventListener('click', surClic);
  const suite = ui.apresBoutique;
  ui.apresBoutique = null;
  if (suite === 'agrandir') return commencerAgrandir();
  if (suite === 'batisseurs') return fenetreBatisseurs();
  if (suite === 'progression') return fenetreProgression();
  if (suite === 'troc') return fenetreTroc();
  if (suite === 'saison') return fenetreSaison();
  if (suite === 'journee') return journee.ouvrir();
  if (suite === 'musee') return musee.ouvrir();
  if (suite === 'fetes') return fetes.ouvrir();
  if (suite) return commencerPose(suite.genre, suite.type, ui.boutique.cible);
}

/** Ce que la beauté de l'île va apporter. Ce qui est déjà obtenu n'encombre pas la liste : un bouton permet de le revoir. */
async function fenetreProgression() {
  const p = progressionIle(E), tous = paliers(), obtenus = tous.filter((x) => p.beaute >= x.seuil).reverse(), suite = tous.filter((x) => p.beaute < x.seuil), prochain = suite[0]?.seuil;
  const ligne = (x) => `<li class="${x.seuil === prochain ? 'prochain' : ''}">${imageHtml(imageType(x.type), 40)}<div><b>${x.nom}</b><small>${x.niveau ? `Niveau ${x.niveau}` : x.genre === 'decor' ? 'Décoration' : 'Bâtiment'}</small></div>${p.beaute >= x.seuil ? '' : `<em>${x.seuil}</em>`}</li>`;
  for (let vus = false; ;) {
    const r = await fenetre(vus ? {
      titre: 'Déjà obtenus',
      corps: `<ul class="paliers obtenus">${obtenus.map(ligne).join('')}</ul>`,
      boutons: [{ id: 'suite', texte: 'Retour', classe: 'bleu' }],
    } : {
      titre: `Île de niveau ${p.niveau}`,
      corps: `<div class="jauge-grande"><i style="width:${p.vers === null ? 100 : Math.round(((p.beaute - p.de) / (p.vers - p.de)) * 100)}%"></i><span>Beauté ${p.beaute}${p.vers !== null ? ` / ${p.vers}` : ''}</span></div>
        ${suite.length ? `<h4 class="paliers-titre">À venir <small>avec la beauté de l’île</small></h4><ul class="paliers">${suite.map(ligne).join('')}</ul>` : '<p>Tout est débloqué. Quelle île magnifique !</p>'}
        <p class="petit">Chaque construction et chaque décoration embellit l’île, surtout à côté des voisins qu’elle aime. Un niveau de plus, c’est un cadeau d’étoiles et une nouvelle décoration. L’histoire de Rose débloque les autres bâtiments.</p>`,
      boutons: [...(obtenus.length ? [{ id: 'obtenus', texte: `Déjà obtenus (${obtenus.length})` }] : []), { id: 'ok', texte: 'Fermer', classe: 'bleu' }],
    });
    if (r !== 'obtenus' && r !== 'suite') return;
    vus = r === 'obtenus';
  }
}

// ---------- La science ----------

/** L'image d'une découverte : ce qu'elle permet de bâtir, ou la ressource qu'elle améliore. */
const imageDecouverte = (d, taille) => (d.ouvre ? imageHtml(imageType(d.ouvre.at(-1)), taille) : icone(['bois', 'pierre', 'ble'].find((r) => d.bonus[r]) || 'savoir', taille - 8));
/** Les découvertes, ère par ère : ce qu'on cherche, ce qu'on sait, et comment passer à l'ère suivante. */
async function fenetreRecherche(montree = null) {
  fermerGuide();
  const savants = trouver(E, 'academie');
  if (!savants) {
    const chantier = E.iles.some((ile) => Object.values(ile.cases).some((c) => c.type === 'academie')), ouvert = estDebloque(E, 'academie');
    const r = await fenetre({
      titre: 'Le savoir', large: 'moyen',
      corps: `<div class="deux-colonnes"><div class="gauche fiche-tete">${imageHtml(imageType('academie', 1), 96)}</div><div><p>Chaque partie jouée vous donne du savoir ${icone('savoir', 24)}, même perdue. Vous en avez déjà <b>${E.science.savoir}</b>.</p>
        <p>${chantier ? 'La Maison des savants est en travaux : bientôt, les premières découvertes !' : ouvert ? 'Bâtissez la Maison des savants : elle en fera des découvertes, et votre ville changera d’ère.' : `La Maison des savants arrive au chapitre ${BATIMENTS.academie.chapitre} : elle en fera des découvertes, et votre ville changera d’ère.`}</p></div></div>`,
      boutons: [{ id: 'non', texte: 'Fermer' }, ...(ouvert && !chantier ? [{ id: 'batir', texte: 'La bâtir', classe: 'vert' }] : [])],
    });
    return r === 'batir' ? ouvrirBoutique({ onglet: 'batiments', montrer: 'academie' }) : undefined;
  }
  let vue = montree || ere(E);
  /** En tête de la fenêtre, quelle que soit l'ère qu'on regarde : ce que les savants cherchent, et où ils en sont. */
  const enCoursHtml = () => {
    const r = E.science.enCours, d = DECOUVERTES[r?.id];
    if (!r) return '';
    return `<section class="recherche-en-cours"><span class="dec-image">${imageDecouverte(d, 48)}</span><div><p><span>En ce moment : <b>${d.nom}</b></span><small data-reste></small></p>
        <div class="jauge-grande" role="progressbar" aria-label="Recherche en cours" aria-valuemin="0" aria-valuemax="100"><i></i><span></span></div></div><button class="petit-bouton violet" data-dec="finir" aria-label="Finir tout de suite, avec des étoiles"></button></section>`;
  };
  /** La barre avance sous les yeux, sans redessiner la fenêtre. */
  const avancer = () => {
    const r = E.science.enCours, bloc = $('.recherche-en-cours', fond), t = maintenant();
    if (!r || !bloc) return;
    const part = partRecherche(r, t), barre = $('.jauge-grande', bloc), prix = `${ICONE.eclair}${prixAcceleration({ chantier: r }, t)} ★`, bouton = $('[data-dec]', bloc);
    barre.setAttribute('aria-valuenow', part);
    $('i', barre).style.width = `${Math.max(3, part)}%`;
    $('span', barre).textContent = `${part}\u00a0%`;
    $('[data-reste]', bloc).textContent = `encore ${duree(r.fin - t)}`;
    if (bouton.dataset.prix !== prix) { bouton.dataset.prix = prix; bouton.innerHTML = prix; }
  };
  const fond = $('#ile-fenetre', scene);
  const dessiner = (haut = true) => {
    const rech = E.science.enCours, la = ere(E), reste = restantes(E, la).length;
    const cartes = decouvertesDe(vue).map((id) => {
      const d = DECOUVERTES[id], su = connait(E, id), encours = rech?.id === id, non = empechement(E, id, true);
      const bas = su ? `<span class="dec-etat su">${ICONE.coche}Découvert</span>`
        : encours ? '<span class="dec-etat">Les savants y travaillent</span>'
          : non === 'ere' ? `<span class="dec-etat">${ICONE.cadenas}</span>`
            : `<span class="prix ${E.science.savoir < d.savoir ? 'manque' : ''}">${icone('savoir', 20)}<b>${d.savoir}</b></span><span class="dec-duree">${ICONE.horloge}${duree(d.heures * 60 * MINUTE)}</span><button class="petit-bouton vert" data-dec="${id}" ${non ? 'disabled' : ''}>Chercher</button>`;
      return `<li class="${su ? 'su' : encours ? 'encours' : non === 'ere' ? 'loin' : ''}"><span class="dec-image">${imageDecouverte(d, 48)}</span><span class="dec-texte"><b>${d.nom}</b><small>${su ? d.mot : `${d.effet}.`}</small></span><span class="dec-bas">${bas}</span></li>`;
    }).join('');
    const suivante = la < NB_ERES ? ERES[la + 1] : null, travaux = savants.c.chantier;
    const suite = vue !== la ? (vue < la ? 'Une ère révolue, et tout ce qu’elle nous a appris.' : `Cette ère s’ouvrira après ${minuscule(ERES[vue - 1].titre)}.`)
      : travaux ? 'La Maison des savants s’agrandit : une nouvelle ère arrive !'
        : reste ? `Encore ${pluriel(reste, 'découverte')}${suivante ? ` avant ${minuscule(suivante.titre)}` : ''}. Chaque partie gagnée fait avancer la recherche de 30 minutes.`
          : suivante ? `Vous avez tout découvert ! La ville est prête pour ${minuscule(suivante.titre)}.` : 'Vous avez tout découvert. Les savants vous disent merci !';
    const corps = $('.panneau-corps', fond), defile = corps.scrollTop;
    corps.innerHTML = typo(`${enCoursHtml()}<div class="eres" role="tablist">${ERES.slice(1).map((x, i) => `<button role="tab" data-ere="${i + 1}" aria-selected="${i + 1 === vue}" class="${i + 1 < la ? 'faite' : i + 1 === la ? 'la' : 'loin'}" style="--ere:${x.couleur}">${bati('academie', i + 1, 44)}<b>${x.nom}</b></button>`).join('')}</div>
      <div class="ere-tete" style="--ere:${ERES[vue].couleur}"><p><b>${ERES[vue].titre}</b> ${ERES[vue].recit}</p><span class="prix">${icone('savoir', 26)}<b>${modeDev() ? '∞' : E.science.savoir}</b></span></div>
      <ul class="decouvertes">${cartes}</ul>
      <p class="ere-suite">${suite}${vue === la && !reste && suivante && !travaux ? ' <button class="petit-bouton orange" data-dec="ere">Changer d’ère</button>' : ''}</p>`);
    corps.scrollTop = haut ? 0 : defile;
    avancer();
  };
  let suite = null;
  const surClic = async (e) => {
    const o = e.target.closest('[data-ere]'), b = e.target.closest('[data-dec]');
    if (o) { vue = Number(o.dataset.ere); return dessiner(); }
    if (!b || b.disabled) return;
    const id = b.dataset.dec, t = maintenant();
    if (id === 'ere') { suite = 'ere'; return ui.fermerFenetre(''); }
    if (id === 'finir') {
      const rech = E.science.enCours;
      if (!rech) return dessiner(false);
      if (!payerEtoiles(prixAcceleration({ chantier: rech }, t))) return dire('Il manque des étoiles. Une partie gagnée ferait avancer la recherche de 30 minutes.');
      rech.fin = t;
      actualiserScience(E, t);
      sauver();
      return ui.fermerFenetre('');
    }
    const avant = E.science.savoir;
    if (!chercher(E, id, true, t).ok) return dessiner(false);
    if (modeDev()) savoirReel = Math.max(0, savoirReel - (avant - E.science.savoir));
    sauver();
    vibrer(15);
    majHud();
    dessiner(); // on remonte : la barre de recherche est en haut
    dire(`Les savants se mettent au travail : « ${DECOUVERTES[id].nom} » dans ${duree(DECOUVERTES[id].heures * 60 * MINUTE)}.`);
  };
  const promesse = fenetre({ titre: 'La Maison des savants', corps: '', classe: 'recherche', large: true });
  dessiner();
  fond.addEventListener('click', surClic);
  const rafraichir = setInterval(() => {
    if (!scene) return clearInterval(rafraichir); // on a quitté l'île
    if (!E.science.enCours) return;
    if (maintenant() >= E.science.enCours.fin) return ui.fermerFenetre?.(''); // trouvé ! l'annonce arrive
    avancer();
  }, 1000);
  await promesse;
  clearInterval(rafraichir);
  fond.removeEventListener('click', surClic);
  majHud();
  if (suite === 'ere') { choisir(savants.n, savants.cle); return fenetreAmelioration(savants.n, savants.cle); }
  if (E.science.annonces.length) tic();
}

/** Les savants ont trouvé quelque chose, ou la ville change d'ère : on le raconte. */
async function annoncerScience() {
  while (E.science.annonces.length && scene) {
    const [genre, id] = E.science.annonces.shift().split(':');
    sauver();
    rendu.gerbe(cam.x, cam.y, 'confettis', temps);
    vibrer(25);
    if (genre === 'd') {
      const d = DECOUVERTES[id], reste = restantes(E, d.ere).length;
      const images = d.ouvre ? d.ouvre.map((type) => imageHtml(imageType(type), d.ouvre.length > 1 ? 84 : 104)).join('') : icone('savoir', 96);
      const r = await fenetre({
        titre: 'Eurêka !', classe: 'nouveau', large: 'moyen',
        corps: `<div class="rayons" aria-hidden="true"></div><div class="trouvaille"><div class="nouveau-image">${images}</div><div><p class="nouveau-nom">${d.nom}</p><p><b>${d.effet}.</b></p><p class="petit">${d.mot}</p></div></div>`,
        boutons: [{ id: 'ok', texte: 'Merveilleux !', classe: 'vert' }, { id: 'suite', texte: reste ? 'Chercher encore' : 'La suite', classe: 'bleu' }],
      });
      if (r === 'suite' && !E.science.annonces.length) { await fenetreRecherche(); return; }
    } else {
      const n = Number(id), x = ERES[n], niveau = n > 3 ? n + 2 : 0;
      const nouveautes = [
        ...(niveau ? MODERNISABLES.map((type) => [imageHtml(imageType(type, niveau), 54), `${BATIMENTS[type].nom}, niveau ${niveau}`]) : []),
        ...decouvertesDe(n).filter((q) => DECOUVERTES[q].ouvre).map((q) => [imageHtml(imageType(DECOUVERTES[q].ouvre.at(-1)), 54), DECOUVERTES[q].nom]),
      ];
      for (const dx of [-2, 2]) rendu.gerbe(cam.x + dx, cam.y - 1, 'confettis', temps + 0.3);
      const r = await fenetre({
        titre: x.titre, classe: 'nouveau ere-nouvelle', large: 'moyen',
        corps: `<div class="rayons" aria-hidden="true"></div><div class="evolution"><figure>${bati('academie', n - 1, 88)}<figcaption>${ERES[n - 1].nom}</figcaption></figure><span class="evolution-fleche" aria-hidden="true">${ICONE.droite}</span><figure class="suivant">${bati('academie', n, 104)}<figcaption>${x.nom}</figcaption></figure></div>
          <p>${x.recit}</p><p class="fiche-sous">${niveau ? 'Vos bâtiments peuvent se moderniser, et voici ce qu’il reste à découvrir :' : 'De nouvelles choses à découvrir :'}</p>
          <ul class="nouveautes">${nouveautes.map(([im, nom]) => `<li>${im}<b>${nom}</b></li>`).join('')}</ul>`,
        boutons: [{ id: 'ok', texte: 'En avant !', classe: 'vert' }, { id: 'suite', texte: 'Les découvertes', classe: 'bleu' }],
      });
      if (r === 'suite' && !E.science.annonces.length) { await fenetreRecherche(); return; }
    }
  }
  majHud();
}

/** Repeindre un toit : on touche une couleur, elle s'applique tout de suite. */
async function fenetreTeinte(n, k) {
  const c = E.iles[n].cases[k], [x, y] = coord(k);
  const fond = $('#ile-fenetre', scene);
  const surClic = (e) => { const b = e.target.closest('[data-teinte]'); if (b && !b.disabled) ui.fermerFenetre(`t:${b.dataset.teinte}`); };
  fond.addEventListener('click', surClic);
  const r = await fenetre({
    titre: `Couleur : ${nomDe(c.type)}`, large: 'moyen',
    corps: `<div class="teintes">${Object.entries(TEINTES).map(([id, t]) => { const ouvert = teinteOuverte(E, id); return `<button class="teinte ${(c.teinte || '') === id ? 'choisie' : ''}" data-teinte="${id}" ${ouvert ? '' : 'disabled'}>${bati(c.type, c.niveau, 72, id)}<b>${t.nom}</b>${ouvert ? '' : `<small>${ICONE.cadenas} Chapitre ${t.chapitre}</small>`}</button>`; }).join('')}</div>`,
  });
  fond.removeEventListener('click', surClic);
  if (!r.startsWith('t:') || !teindre(E, n, x, y, r.slice(2))) return;
  sauver();
  const centre = centreCase(E.iles[n], n, x, y);
  rendu.pop(n, k, 'fini', temps);
  rendu.gerbe(centre.x, centre.y - 0.2, 'etoiles', temps);
  son.gomme();
  son.montee(9);
  vibrer(12);
}

/** Le troc : trois d'une ressource contre une autre (deux avec les comptoirs), ou de plus en plus contre une étoile. */
async function fenetreTroc() {
  let de = RESSOURCES.reduce((a, b) => (E.ressources[b] > E.ressources[a] ? b : a)), vers = RESSOURCES.reduce((a, b) => (E.ressources[b] < E.ressources[a] ? b : a));
  if (vers === de) vers = RESSOURCES.find((x) => x !== de);
  const dessiner = () => {
    const jour = jourCle(new Date()), taux = tauxTroc(E), max = trocMax(E, de), choix = [...new Set([1, 5, 20, 100, max])].filter((q) => q > 0 && q <= max).slice(-4), prix = prixVente(E, jour);
    const rangee = (nom, liste, actif) => `<div class="troc-rangee">${liste.map((x) => `<button class="troc-res" data-${nom}="${x}" aria-pressed="${x === actif}">${icone(x, 32)}<b>${x === 'etoiles' ? 'étoiles' : NOMS_RESSOURCES[x]}</b><small>${x === 'etoiles' ? solde() : E.ressources[x]}</small></button>`).join('')}</div>`;
    const offres = vers === 'etoiles'
      ? (E.ressources[de] >= prix ? `<button class="petit-bouton vert" data-vendre>${prix} ${NOMS_RESSOURCES[de]} → 1 étoile</button>` : `<p class="alerte-texte">Il faut ${prix} ${NOMS_RESSOURCES[de]} pour la prochaine étoile.</p>`)
      : choix.map((q) => `<button class="petit-bouton vert" data-q="${q}">${q * taux} ${NOMS_RESSOURCES[de]} → ${q} ${NOMS_RESSOURCES[vers]}</button>`).join('') || `<p class="alerte-texte">Il faut au moins ${taux} ${NOMS_RESSOURCES[de]}.</p>`;
    $('#ile-fenetre .panneau-corps', scene).innerHTML = `<p>${vers === 'etoiles' ? 'À chaque étoile, le prix double. Il redescend chaque matin.' : `Les bateaux vous donnent 1 contre ${taux} de ce que vous avez en trop.`}</p>
      <div class="troc"><div><p class="fiche-sous">Je donne</p>${rangee('de', RESSOURCES, de)}</div><div><p class="fiche-sous">Je voudrais</p>${rangee('vers', [...RESSOURCES, 'etoiles'], vers)}</div></div>
      <div class="troc-choix">${offres}</div>`;
  };
  const promesse = fenetre({ titre: 'Troc des bateaux', corps: '', large: 'moyen', boutons: [{ id: 'ok', texte: 'Fermer', classe: 'bleu' }] });
  dessiner();
  const fond = $('#ile-fenetre', scene);
  const surClic = (e) => {
    const b = e.target.closest('[data-de], [data-vers], [data-q], [data-vendre]');
    if (!b) return;
    const conclu = (texte) => { sauver(); majHud(); vibrer(12); dire(texte, 2000); };
    if (b.dataset.de) { if (b.dataset.de === vers) vers = de; de = b.dataset.de; }
    else if (b.dataset.vers) { if (b.dataset.vers === de) de = vers === 'etoiles' ? RESSOURCES.find((x) => x !== de) : vers; vers = b.dataset.vers; }
    else if (b.dataset.vendre !== undefined) { if (vendre(E, de, jourCle(new Date()))) { ajouterEtoiles(1, 'troc'); son.montee(8); conclu('Vendu : +1 étoile !'); } }
    else if (troquer(E, de, vers, Number(b.dataset.q))) conclu(`Échangé : +${b.dataset.q} ${NOMS_RESSOURCES[vers]} !`);
    dessiner();
  };
  fond.addEventListener('click', surClic);
  await promesse;
  fond.removeEventListener('click', surClic);
  majActions();
}

async function fenetreSaison() {
  const actuelle = E.saison || 'auto', IMAGES = { printemps: 'cerisier', ete: 'arbre', automne: 'automne', hiver: 'bonhomme' };
  const fond = $('#ile-fenetre', scene);
  const surClic = (e) => { const b = e.target.closest('[data-saison]'); if (b) ui.fermerFenetre(`s:${b.dataset.saison}`); };
  fond.addEventListener('click', surClic);
  const carte = (id, nom, img) => `<button class="teinte ${actuelle === id ? 'choisie' : ''}" data-saison="${id}">${sprite(S.decor[img], 60)}<b>${nom}</b></button>`;
  const r = await fenetre({
    titre: 'Saison et lumière', large: 'moyen',
    corps: `<div class="teintes">${carte('auto', 'Le calendrier', IMAGES[saisonDuJour(new Date())])}${Object.entries(SAISONS).map(([id, x]) => carte(id, x.nom, IMAGES[id])).join('')}</div>`,
    boutons: [{ id: 'jour', texte: E.jour === 'clair' ? 'Le soir tombe : non' : 'Le soir tombe : oui', classe: E.jour === 'clair' ? 'gris' : 'violet' }, { id: 'meteo', texte: `Pluie, brume… : ${E.meteo.off ? 'non' : 'oui'}`, classe: E.meteo.off ? 'gris' : 'violet' }, { id: 'ok', texte: 'Fermer', classe: 'bleu' }],
  });
  fond.removeEventListener('click', surClic);
  if (r === 'jour') { if (E.jour === 'clair') delete E.jour; else E.jour = 'clair'; majHeure(); sauver(); return fenetreSaison(); }
  if (r === 'meteo') { E.meteo.off = !E.meteo.off; majHeure(); majHud(); sauver(); return fenetreSaison(); }
  if (!r.startsWith('s:')) return;
  if (r === 's:auto') delete E.saison; else E.saison = r.slice(2);
  sauver();
}

/** La boutique aux pièces est dans le jeu Puzzle. */
function boutiquePieces() {
  demanderBoutique();
  allerJouer('puzzle');
}

/** Quitter l'île pour un jeu (ou l'accueil) ; le bouton Retour du jeu ramène ici. */
function allerJouer(adresse) {
  const partir = () => { location.hash = `#/${adresse}`; };
  // une fenêtre vient de se fermer : son « retour » est encore en route, on part juste après lui
  if (popIgnores) {
    const i = apresRetour.length - 1, avant = apresRetour[i];
    apresRetour[i] = () => { avant?.(); partir(); };
  } else partir();
}

function fenetreJouer() {
  const a = attentes(E), bas = (id, texte, fort) => `${etiquettes(a[id])}${a[id] && !fort ? '' : `<small>${texte}</small>`}`;
  const cartes = [
    `<button class="jeu" data-aller="niveaux"><span class="jeu-ic aventure">${ICONE.etoile}</span><span><b>Aventure</b>${bas('niveaux', 'La route des jours')}</span></button>`,
    ...JEUX.filter((j) => !j.bientot).map((j) => `<button class="jeu" data-aller="${j.id}"><span class="jeu-ic">${j.icone}</span><span><b>${j.nom}</b>${bas(j.id, j.resume?.() || j.description || '', j.resume?.())}</span></button>`),
  ].join('');
  const fond = $('#ile-fenetre', scene);
  const surClic = (e) => {
    const b = e.target.closest('[data-aller]');
    if (!b) return;
    const vers = b.dataset.aller;
    ui.fermerFenetre('', { ensuite: () => { location.hash = `#/${vers}`; } });
  };
  fond.addEventListener('click', surClic);
  fenetre({ titre: 'Jouer pour gagner des étoiles', corps: `<p class="intro-jouer">Chaque partie rapporte des étoiles : revenez ensuite les dépenser sur l’île.</p><div class="jeux">${cartes}</div>`, large: true })
    .then(() => fond.removeEventListener('click', surClic));
}

// ---------- Le guide ----------

function montrerGuide(texte, cible = null, ms = 9000, humeur = 'calme') {
  if (!scene || ui.mode !== 'libre' || ui.fenetre || ui.visite) return; // pas pendant qu'on pose, qu'une fenêtre est ouverte ou que le tutoriel tourne
  const g = $('#ile-guide', scene);
  const range = cible?.genre === 'bouton' && RANGES[cible.id];
  $('#ile-guide p', scene).innerHTML = `${typo(texte)}${range ? `<button class="petit-bouton vert" data-vers="${cible.id}">${range}</button>` : ''}`;
  $('#ile-guide .guide-tete', scene).innerHTML = portrait(humeur, 76, true);
  g.hidden = false;
  son.rose();
  if (!reduit()) g.animate([{ transform: 'translateY(20px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
  ui.guide = { cible };
  $$('.hud .appel', scene).forEach((b) => b.classList.remove('appel'));
  if (cible?.genre === 'bouton') $(`#ile-${cible.id}`, scene)?.classList.add('appel');
  if (cible?.genre === 'case') montrerCase(cible.n, cible.cle);
  clearTimeout(montrerGuide.minuterie);
  if (ms) montrerGuide.minuterie = setTimeout(fermerGuide, ms);
}
function fermerGuide() {
  if (!ui?.guide || !scene) return;
  ui.guide = null;
  $('#ile-guide', scene).hidden = true;
  $$('.hud .appel', scene).forEach((b) => b.classList.remove('appel'));
}
/** Ce qui est rangé derrière Rose, et qu'un conseil ouvre directement. */
const RANGES = { carnet: 'Ouvrir le carnet', science: 'Les découvertes' };
function allerVers(id) {
  fermerGuide();
  return { carnet: () => rose.carnet(), science: () => fenetreRecherche(), journee: () => journee.ouvrir(), fete: () => fetes.ouvrir(), iles: fenetreIles, aide: () => rose.aide(), options: fenetreOptions }[id]?.();
}
const prochainConseil = () => { const x = rose.etape(); return x?.cible ? x : conseil(E, solde(), maintenant(), E.active); };
function donnerConseil() {
  const c = prochainConseil();
  if (c.cible?.genre === 'bouton' && RANGES[c.cible.id]) return allerVers(c.cible.id);
  montrerGuide(c.texte, c.cible, 9000, c.humeur || (c.cible ? 'montre' : 'calme'));
}

// ---------- Module ----------

/** On touche Rose : son conseil du moment, et tout ce qu'on n'a pas besoin de voir en permanence. */
async function fenetreRose() {
  const carnet = rose.resume(), n = ui.demandes.length, pret = ui.demandes.some((x) => x.pret), fete = fetes.pastille(), rech = E.science.enCours;
  const entrees = [
    ['carnet', ICONE.livre, 'Mon carnet', carnet ? `Chapitre ${carnet.chapitre} · ${carnet.faits}/${carnet.total}` : 'Toute l’histoire', carnet?.pret ? '!' : ''],
    ['journee', journee.icone(), 'Ma journée', pret ? 'Un voisin vous attend' : n ? `${pluriel(n, 'voisin')} à aider` : 'Pêche, potager…', n || ''],
    ['science', sprite(S.fiole, 36), 'Découvertes', rech ? `Recherche : ${partRecherche(rech, maintenant())}\u00a0%` : savoirPret() ? 'Une idée !' : `${modeDev() ? '∞' : E.science.savoir} de savoir`, savoirPret() ? '!' : ''],
    ...(fete ? [['fete', fete.image, fete.nom, fete.reste, '']] : []),
    ...(ouvertes() > 1 ? [['iles', ICONE.agrandir, 'Mes îles', ILES[E.active].nom, '']] : []),
    ['aide', ICONE.question, 'Questions', 'Rose répond', ''],
    ['options', ICONE.options, 'Options', 'Les réglages', ''],
  ];
  const r = await fenetre({
    titre: 'Rose', classe: 'menu-rose', large: 'moyen',
    corps: `<div class="menu-tete">${portrait('calme', 72, true)}<p class="bulle-rose">${prochainConseil().texte}</p><button class="petit-bouton vert" data-r="conseil">Montrez-moi</button></div>
      <div class="menu-tuiles">${entrees.map(([id, ic, nom, sous, compte]) => `<button class="menu-tuile" data-r="${id}"><span class="menu-ic m-${id}">${ic}</span><span><b>${nom}</b><small>${sous}</small></span>${compte ? `<i class="compte ${id === 'journee' && !pret ? '' : 'pret'}">${compte}</i>` : ''}</button>`).join('')}</div>`,
  });
  if (!scene) return;
  if (r === 'conseil') return donnerConseil();
  return allerVers(r);
}

/** Aller d'une île à l'autre. */
async function fenetreIles() {
  const o = ouvertes();
  const r = await fenetre({
    titre: 'Mes îles', large: 'moyen',
    corps: `<div class="menu-tuiles">${ILES.slice(0, o).map((ile, i) => `<button class="menu-tuile" data-r="${i}" ${i === E.active ? 'aria-current="true"' : ''}><span class="menu-ic m-iles">${ICONE.maison}</span><span><b>${ile.nom}</b><small>${i === E.active ? 'Vous y êtes' : pluriel(Object.values(E.iles[i].cases).filter((c) => BATIMENTS[c.type]).length, 'bâtiment')}</small></span></button>`).join('')}</div>${o < ILES.length ? '<p class="petit">D’autres îles apparaîtront au fil du carnet.</p>' : ''}`,
  });
  if (r === '' || !scene) return;
  E.active = Number(r);
  ui.rubanVu = null;
  deselectionner();
  majRuban();
  volerVers(cameraPourIle(E.active), 900);
}

/** Les options de l'île. */
async function fenetreOptions() {
  const amb = { ...lireAmbiance() }, vib = amb.vibrations;
  const r = await fenetre({
    titre: 'Options', corps: '',
    boutons: [
      { id: 'tutoriel', texte: 'Revoir le tutoriel', classe: 'vert' },
      { id: 'saison', texte: 'Saison et lumière', classe: 'orange' },
      { id: 'fetes', texte: 'Les fêtes de l’année', classe: 'jaune' },
      { id: 'musique', texte: `Musique : ${amb.musique ? 'oui' : 'non'}`, classe: amb.musique ? 'bleu' : 'gris' },
      { id: 'sons', texte: `Sons : ${amb.sons ? 'oui' : 'non'}`, classe: amb.sons ? 'bleu' : 'gris' },
      ...(navigator.vibrate ? [{ id: 'vibrations', texte: `Vibrations : ${vib ? 'oui' : 'non'}`, classe: vib ? 'bleu' : 'gris' }] : []),
    ],
    classe: 'options',
  });
  if (r === 'tutoriel') return tutoriel();
  if (r === 'saison') return fenetreSaison();
  if (r === 'fetes') return fetes.ouvrir();
  if (r === 'musique' || r === 'sons') { reglerAmbiance({ [r]: !amb[r] }); son.montee(8); return fenetreOptions(); }
  if (r === 'vibrations') { reglerAmbiance({ vibrations: !vib }); vibrer(30); return fenetreOptions(); }
}

// ---------- Le tutoriel ----------

/** Rose fait visiter l'île ; `dejaBonjour` : elle vient de se présenter, on commence tout de suite. */
async function tutoriel(dejaBonjour = false) {
  if (!scene || ui.visite) return;
  if (ui.mode === 'agrandir') finirAgrandir();
  else if (ui.mode !== 'libre') sortirModePose();
  fermerGuide();
  deselectionner();
  dire('');
  ui.visite = true;
  ui.inertie = null;
  scene.classList.add('en-visite');
  const sel = (q) => () => $(q, scene), tuileMenu = (id) => sel(`.menu-tuile[data-r="${id}"]`);
  let depart = null, visite = null;
  /** Une case à montrer : un bâtiment s'il y en a, sinon des arbres, un buisson, des rochers. */
  const caseAMontrer = () => {
    const ile = E.iles[E.active], cles = Object.keys(ile.terre);
    return cles.find((k) => BATIMENTS[ile.cases[k]?.type] && !ile.cases[k].chantier)
      || ['foret', 'buisson', 'montagne', 'herbe'].reduce((t, genre) => t || cles.find((k) => terrainDe(ile, ...coord(k)) === genre && !ile.cases[k] && !ile.travaux[k]), null);
  };
  visite = visiter({
    hote: scene, portrait: (h) => portrait(h, 70, true), ecran: () => ({ l: scene.offsetWidth, h: scene.offsetHeight }),
    // la scène peut être tournée d'un quart de tour : on revient à son propre repère
    cadre: (el) => { const r = el.getBoundingClientRect(), a = versScene(r.right, r.top), b = versScene(r.left, r.bottom); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), l: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; },
    etapes: [
      ...(dejaBonjour ? [] : [{ texte: 'Bonjour, c’est Rose ! Je vous fais visiter l’île ? Cela prend une minute.', humeur: 'rit', suivant: 'Oui, montrez-moi' }]),
      { texte: 'Glissez le doigt sur la mer pour vous promener. Essayez ! Deux doigts servent à zoomer.', libre: true, humeur: 'parle', bravo: 'Très bien ! C’est tout ce qu’il faut savoir pour se promener.',
        avant: () => { depart = { x: cam.x, y: cam.y }; }, fait: () => !ui.vol && Math.hypot(cam.x - depart.x, cam.y - depart.y) > 1, apres: () => { ui.inertie = null; volerVers(cameraPourIle(E.active), 500); } },
      { texte: 'Voici vos étoiles. On les gagne en jouant, et elles servent à bâtir votre village.', cible: sel('#ile-etoiles') },
      { texte: 'Touchez-les pour voir le reste : bois, pierre, blé… Les habitants en récoltent même quand l’appli est fermée. Quand une réserve est pleine, une bulle apparaît sur l’île : touchez-la.', cible: sel('#ile-res'),
        avant: () => ouvrirReserves(true), apres: () => ouvrirReserves(false) },
      { texte: '« Jouer » ouvre vos jeux. Chaque partie rapporte des étoiles, et une partie gagnée fait avancer vos chantiers de 30 minutes !', cible: sel('#ile-jouer') },
      { texte: 'Pour bâtir ou décorer, c’est ici. Touchez « Construire » !', cible: sel('#ile-construire') },
      { texte: 'Choisissez une case : son prix est écrit en bas. Ensuite, touchez la case qui vous plaît, puis la coche verte.', cible: sel('#ile-fenetre .cases .carte'),
        avant: () => { ouvrirBoutique({ onglet: 'batiments' }).then(() => { if (scene && ui.visite === 'boutique') visite.suivant(); }); ui.visite = 'boutique'; return new Promise((ok) => setTimeout(ok, 420)); },
        apres: () => { ui.visite = true; ui.fermerFenetre?.(''); } },
      { texte: 'Touchez une case de l’île : son nom s’affiche, et tout ce qu’on peut y faire apparaît ici.', cible: sel('#ile-actions'),
        avant: () => { const k = caseAMontrer(); if (k) choisir(E.active, k); return new Promise((ok) => setTimeout(ok, 350)); }, apres: deselectionner },
      { texte: 'Le niveau de votre île : plus elle est belle, plus il monte, et plus il y a de choses à bâtir.', cible: sel('#ile-niveau'),
        avant: () => $('#ile-niveau', scene).classList.add('ouvert'), apres: () => $('#ile-niveau', scene)?.classList.remove('ouvert') },
      { texte: 'Et moi, je suis toujours là ! Tout le reste est rangé derrière mon portrait. Regardez…', cible: sel('#ile-carnet'), humeur: 'rit', suivant: 'Voyons cela' },
      { texte: 'Mon carnet : l’histoire du Grand Phare, chapitre après chapitre. En chemin, chacun de vos jeux aura sa maison sur l’île.', cible: tuileMenu('carnet'),
        avant: () => { fenetreRose(); return new Promise((ok) => setTimeout(ok, 420)); } },
      { texte: 'Votre journée : deux voisins à aider, la pêche, le potager, les papillons… Vos trouvailles iront au musée.', cible: tuileMenu('journee') },
      { texte: 'Chaque partie donne aussi du savoir. Avec la Maison des savants, vous ferez des découvertes, et la ville changera d’ère.', cible: tuileMenu('science') },
      { texte: 'Un doute ? Posez-moi une question, ou touchez « Montrez-moi » : je vous dis quoi faire.', cible: tuileMenu('aide') },
      { texte: 'C’est tout ! Pour revoir ce tutoriel : Rose, puis « Options ».', cible: tuileMenu('options'), humeur: 'rit' },
    ],
  });
  const fini = await visite.fini;
  if (!scene || fini === null) return; // on a quitté l'île en route : il sera proposé de nouveau
  ui.fermerFenetre?.(''); // le menu de Rose, ouvert pour la visite
  ui.visite = false;
  scene.classList.remove('en-visite');
  noterVisite('ile');
  if (!fini) dire('Pour revoir le tutoriel : touchez Rose, puis « Options ».', 5000);
  volerVers(cameraPourIle(E.active), 500);
  setTimeout(() => { if (scene) suivreRose(); }, fini ? 700 : 5200);
}
function construireScene() {
  racine.innerHTML = `
    <div class="ile-scene">
      <canvas class="ile-toile" aria-label="Votre île. Faites glisser pour vous déplacer, touchez pour choisir."></canvas>
      <div class="hud">
        <div class="hud-hg">
          <button class="rond bleu" id="ile-accueil" aria-label="Retour à l’accueil">${ICONE.maison}</button>
          <button class="niveau" id="ile-niveau">
            <span class="niveau-badge"><b id="ile-niveau-n">1</b></span>
            <span class="niveau-info"><b id="ile-beaute">Beauté 0</b><span class="jauge"><i id="ile-jauge"></i></span><small id="ile-prochain"></small></span>
          </button>
        </div>
        <div class="hud-hc">
          <div class="ruban">
            <button class="ruban-fleche" id="ile-prec" aria-label="Île précédente">${ICONE.gauche}</button>
            <button class="ruban-nom" id="ile-nom" aria-label="Revenir au centre de l’île"></button>
            <button class="ruban-fleche" id="ile-suiv" aria-label="Île suivante">${ICONE.droite}</button>
          </div>
        </div>
        <div class="hud-hd" id="ile-res">${capsules()}</div>
        <div class="hud-bg">
          <button class="gros-bouton jouer" id="ile-jouer"><span class="gb-ic">${ICONE.etoile}</span><span>Jouer</span></button>
          <button class="gros-bouton bouton-rose" id="ile-carnet">${portrait('calme', 48)}<span>Rose</span><span class="compte" hidden>!</span></button>
        </div>
        <div class="hud-bd">
          <button class="rond vert" id="ile-ramasser" aria-label="Tout ramasser" hidden>${ICONE.panier}<span class="compte">0</span></button>
          <button class="gros-bouton construire" id="ile-construire"><span class="gb-ic">${ICONE.marteau}</span><span>Construire</span></button>
        </div>
        <div class="hud-actions" id="ile-actions" hidden></div>
        <div class="hud-etiquette" id="ile-etiquette" hidden></div>
        <div class="hud-valider" id="ile-valider" hidden>
          <button class="rond rouge" id="ile-annuler" aria-label="Annuler">${ICONE.croix}</button>
          <button class="rond" id="ile-tourner" aria-label="Tourner" hidden>${ICONE.tourner}</button>
          <button class="rond vert grand" id="ile-ok" aria-label="Poser ici">${ICONE.coche}</button>
        </div>
        <div class="hud-bandeau" id="ile-bandeau" hidden></div>
        <button class="gros-bouton terminer" id="ile-terminer" hidden><span class="gb-ic">${ICONE.coche}</span><span>Terminé</span></button>
        <p class="hud-toast" id="ile-toast" aria-live="polite" hidden></p>
        <div class="hud-guide" id="ile-guide" hidden>
          <button class="guide-tete" aria-label="Rose : ses demandes et ses conseils"></button>
          <p></p>
          <button class="guide-fermer" aria-label="Fermer le conseil">${ICONE.croix}</button>
        </div>
      </div>
      <div class="ile-fenetre" id="ile-fenetre" hidden></div>
    </div>`;
  scene = $('.ile-scene', racine);
  toile = $('.ile-toile', scene);
}

function brancher() {
  const reveiller = () => { derniereAction = performance.now(); };
  scene.addEventListener('pointerdown', reveiller, true);
  scene.addEventListener('wheel', reveiller, { capture: true, passive: true });
  suivreGestes(toile, versScene, {
    toucher: (p) => { ouvrirReserves(false); toucher(p); },
    debutGlisse(p) {
      ui.vol = null;
      ui.inertie = null;
      if ((ui.mode === 'poser' || ui.mode === 'deplacer') && ui.pose) {
        const w = versMonde(cam, p.x, p.y), sous = caseSous(E, ouvertes(), w.x, w.y);
        if (sous && sous.n === ui.pose.n && sous.cle === ui.pose.cle) return 'objet';
      }
      return 'camera';
    },
    glisse(p, dx, dy, genre) {
      if (genre === 'objet') {
        const w = versMonde(cam, p.x, p.y - cam.z * 0.3), sous = caseSous(E, ouvertes(), w.x, w.y);
        if (sous && sous.n === ui.pose.n && sous.cle !== ui.pose.cle) { ui.pose.cle = sous.cle; majValider(); }
        return;
      }
      cam = { ...cam, x: cam.x - dx / cam.z, y: cam.y - dy / cam.z };
      fermerGuide();
      ouvrirReserves(false);
    },
    finGlisse(vx, vy, genre) {
      if (genre === 'camera' && !reduit()) ui.inertie = { vx, vy };
    },
    pince(c, facteur, dx, dy) {
      const { min, max } = limitesZoom();
      cam = zoomAutour({ ...cam, x: cam.x - dx / cam.z, y: cam.y - dy / cam.z }, c.x, c.y, facteur, min, max);
    },
    molette(p, facteur) {
      const { min, max } = limitesZoom();
      ui.vol = null;
      cam = zoomAutour(cam, p.x, p.y, facteur, min, max);
    },
  });
  const sur = (id, f) => $(`#${id}`, scene).addEventListener('click', f);
  sur('ile-accueil', () => revenir(''));
  sur('ile-niveau', fenetreProgression);
  sur('ile-jouer', () => { fermerGuide(); fenetreJouer(); });
  // son portrait, sur le bouton comme dans la bulle quand elle parle
  const toucherRose = () => { fermerGuide(); if (chapitrePret(E)) rose.carnet(); else fenetreRose(); };
  sur('ile-carnet', toucherRose);
  sur('ile-ramasser', toutRecolter);
  sur('ile-construire', () => { fermerGuide(); deselectionner(); ouvrirBoutique(); });
  sur('ile-ok', () => (ui.mode === 'agrandir' ? acheter() : confirmerPose()));
  sur('ile-tourner', tournerPose);
  sur('ile-annuler', () => {
    if (ui.mode === 'agrandir') { ui.agrandirChoix = null; $('#ile-valider', scene).hidden = true; return; }
    sortirModePose();
    dire('');
  });
  sur('ile-terminer', () => finirAgrandir()); // (sans l'événement du clic, qui passerait pour « dejaRetire »)
  sur('ile-prec', () => changerIle(-1));
  sur('ile-nom', () => { deselectionner(); volerVers(cameraPourIle(E.active), 700); }); // perdu ? on revient sur l'île
  sur('ile-suiv', () => changerIle(1));
  // les étoiles ouvrent les réserves ; toucher une réserve explique d'où elle vient
  const ORIGINES = {
    bois: ['Le bois vient des cabanes de bûcheron, des forêts qu’on abat et des buissons.', null],
    pierre: ['La pierre vient de la carrière, des rochers qu’on casse et des cailloux. Les bateaux en échangent aussi : « Construire », « L’île », « Troc ».', null],
    ble: ['Le blé vient des champs et des fermes. Touchez leur bulle pour le ramasser.', null],
    pieces: ['Les pièces de puzzle viennent de l’Atelier du puzzle. Chaque partie gagnée et chaque mission le font avancer, et l’Aventure en offre tous les 10 jours. Sa boutique en vend aussi, dans le jeu Puzzle.', null],
    habitants: ['Les habitants vivent dans les maisons, les cabanes, les fermes et les villages. Ils travaillent tout seuls.', null],
  };
  $('#ile-res', scene).addEventListener('click', (e) => {
    const c = e.target.closest('.capsule');
    if (c?.dataset.res === 'etoiles') return ouvrirReserves(!$('#ile-res', scene).classList.contains('ouvert'));
    if (c) { const [texte, cible] = ORIGINES[c.dataset.res]; montrerGuide(texte, cible, 7000); }
  });
  $('#ile-guide', scene).addEventListener('click', (e) => {
    const vers = e.target.closest('[data-vers]')?.dataset.vers;
    if (vers) return allerVers(vers);
    if (e.target.closest('.guide-tete')) toucherRose(); else fermerGuide();
  });
  $('#ile-actions', scene).addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (b) { vibrer(8); action(b.dataset.action); }
  });
  surTouche = (e) => {
    if (e.key !== 'Escape' || !racine) return;
    if (ui.fenetre) ui.fermerFenetre?.('');
    else if (ui.mode === 'poser' || ui.mode === 'deplacer') sortirModePose();
    else if (ui.mode === 'agrandir') finirAgrandir();
    else deselectionner();
  };
  document.addEventListener('keydown', surTouche);
  surRedimension = () => orienter();
  window.addEventListener('resize', surRedimension);
  screen.orientation?.addEventListener?.('change', surRedimension);
  surVisibilite = () => { if (!document.hidden) { recoucher(); dernier = performance.now(); tic(); } };
  document.addEventListener('visibilitychange', surVisibilite);
  window.addEventListener('popstate', surRetour);
}

function changerIle(sens) {
  const n = Math.max(0, Math.min(ouvertes() - 1, E.active + sens));
  if (n === E.active) return;
  E.active = n;
  deselectionner();
  majRuban();
  volerVers(cameraPourIle(n), 900);
}

/** Au retour d'une partie : les étoiles gagnées arrivent sur l'île. */
function accueillir() {
  const gagnees = modeDev() || E.soldeVu === undefined ? 0 : solde() - E.soldeVu;
  if (E.niveauVu !== undefined && niveauIle(E) > E.niveauVu) ui.aAnnoncer ??= deblocages(); // un niveau passé juste avant de partir : son cadeau attend
  if (!E.rose) {
    const nouvelle = !E.tuto && !beauteTotale(E);
    E.rose = E.tuto = true;
    if (nouvelle) { ajouterEtoiles(BIENVENUE.etoiles, 'bienvenue'); E.ressources.bois += BIENVENUE.bois; }
    sauver();
    setTimeout(async () => {
      if (!scene) return;
      const r = await fenetre({
        titre: nouvelle ? 'Bienvenue sur votre île !' : 'Rallumons le Grand Phare !', large: 'moyen', classe: 'carnet',
        corps: `<div class="carnet-pages"><div class="carnet-gauche">${portrait('rit', 112, true)}</div><div><p class="bulle-rose">Bonjour ! Je suis Rose, votre voisine. ${nouvelle ? 'Ensemble, nous allons bâtir un village et rallumer le Grand Phare ! Voici de quoi commencer.' : 'Votre île est ravissante. Et si nous rallumions le Grand Phare, sur le rocher d’à côté ? J’ai tout noté dans mon carnet.'}</p>
          ${nouvelle ? `<p class="cadeau"><b>+${BIENVENUE.etoiles}</b> ${icone('etoiles', 34)} <b>+${BIENVENUE.bois}</b> ${icone('bois', 40)}</p>` : ''}</div></div>`,
        boutons: [{ id: 'passer', texte: 'Passer le tutoriel' }, { id: 'ok', texte: 'Montrez-moi !', classe: 'vert' }],
      });
      if (!scene) return;
      majHud();
      if (r === 'ok') return tutoriel(true);
      noterVisite('ile');
      suivreRose();
    }, 700);
    return;
  }
  if (!visiteVue('ile')) {
    sauver();
    setTimeout(() => { if (scene && !ui.fenetre) tutoriel(); }, 900);
    return;
  }
  if (fetes.aSaluer()) {
    sauver();
    setTimeout(() => { if (scene && !ui.fenetre) fetes.saluer(); }, 900);
    return;
  }
  if (gagnees > 0) {
    sauver();
    setTimeout(() => {
      if (!scene) return;
      montrerGuide(`Bravo ! Vous avez gagné <b>${pluriel(gagnees, 'étoile')}</b> en jouant. De quoi construire !`, { genre: 'bouton', id: 'construire' }, 7000);
      const depart = posScene($('#ile-jouer', scene)), b = posScene($('#ile-etoiles .capsule-ic', scene));
      if (reduit()) return;
      for (let i = 0; i < Math.min(gagnees, 8); i++) {
        const el = document.createElement('span');
        el.className = 'vol';
        el.innerHTML = icone('etoiles', 30);
        el.style.left = `${depart.x - 15}px`;
        el.style.top = `${depart.y - 15}px`;
        $('.hud', scene).append(el);
        el.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(${(b.x - depart.x) * 0.4}px, ${(b.y - depart.y) * 0.4 - 80}px) scale(1.4)`, opacity: 1, offset: 0.45 }, { transform: `translate(${b.x - depart.x}px, ${b.y - depart.y}px) scale(.8)`, opacity: 1 }],
          { duration: 1000, delay: 300 + i * 110, easing: 'ease-in-out', fill: 'backwards' }).finished.then(() => el.remove(), () => el.remove());
      }
    }, 500);
    return;
  }
  if (E.fetes.recus > E.fetes.dit) { setTimeout(() => { if (scene && !ui.fenetre) fetes.annoncerCadeau(); }, 900); return; }
  if (chapitrePret(E) || rose.etape()) { setTimeout(() => { if (scene) suivreRose(); }, 900); return; }
  // de temps en temps, un conseil pour savoir quoi faire
  const c = conseil(E, solde(), maintenant(), E.active);
  if (c.cible?.genre === 'case' || !Object.keys(E.iles[0].cases).length) setTimeout(() => montrerGuide(c.texte, c.cible), 900);
}

/**
 * Pour l'accueil : une miniature de l'île du joueur et ce qui l'attend là-bas (sans ouvrir l'écran).
 * @returns {{ miniature: string, peindre: (canvas) => void, niveau: number, beaute: number, aRamasser: number, chantiers: number, bouteille: boolean, chapitrePret: boolean, chapitre: string }}
 */
export function apercuIle() {
  const etat = migrer(JSON.parse(JSON.stringify(lire(CLE, null))), maintenant());
  oublierEssais(etat);
  const t = maintenant();
  actualiser(etat, t); // une copie : rien n'est enregistré
  const ile = etat.iles[0], { x0, y0, x1, y1 } = ile.ext;
  const L = x1 - x0 + 3, H = y1 - y0 + 3;
  const taille = Math.max(2, Math.min(18, Math.floor(150 / L), Math.floor(170 / H)));
  const miniature = `<canvas class="miniature" width="${L * 16}" height="${H * 16}" style="width:${L * taille}px;height:${H * taille}px" aria-hidden="true"></canvas>`;
  /** Dessine la miniature dans son canvas (les tuiles une à une, sans bavure entre elles). */
  function peindre(toileMini) {
    if (!toileMini) return;
    const planches = chargerPlanches();
    planches.pret.then(() => {
      const tenue = planches.tenue(saisonDe(etat, new Date())), g = toileMini.getContext('2d');
      if (!tenue) return;
      g.fillStyle = '#639bff';
      g.fillRect(0, 0, toileMini.width, toileMini.height);
      g.drawImage(peindreSol(ile, tenue, 0).sol, (1 - MARGE) * 16, (1 - MARGE) * 16);
      for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
        const img = imageCase(ile, x, y, t);
        if (!img.sol) morceaux(img, (nom, sx, sy, l, h, dx, dy) => { const im = tenue.image(nom); if (im) g.drawImage(im, sx, sy, l, h, (x - x0 + 1) * 16 + dx, (y - y0 + 1) * 16 + dy, l, h); }, tenue.neige);
      }
    });
  }
  const aRamasser = recoltesPretes(etat, t);
  const p = progressionIle(etat);
  return { miniature, peindre, niveau: p.niveau, beaute: p.beaute, aRamasser, chantiers: chantiers(etat).length, bouteille: Boolean(etat.tresor), fete: feteDe(etat, new Date()), etat, chapitrePret: chapitrePret(etat), chapitre: chapitreActuel(etat) ? `Chapitre ${chapitre(etat)} : ${chapitreActuel(etat).titre}` : 'Le Grand Phare brille !' };
}

export default {
  id: 'ile',
  nom: 'Mon île',
  pleinEcran: true,

  monter(conteneur) {
    racine = conteneur;
    charger();
    actualiser(E, maintenant());
    E.active = Math.min(E.active || 0, ouvertes() - 1);
    ui = { mode: 'libre', selection: null, pose: null, agrandir: null, agrandirChoix: null, guide: null, vol: null, inertie: null, fenetre: false, demandes: [], temps: { id: 'clair', force: 1 } };
    dernieresRessources = null;
    signatureActions = '';
    majHeure();
    rose = creerRose({
      etat: () => E, scene: () => scene, fenetre, fermer: () => ui.fermerFenetre?.(''), dire, guider: montrerGuide, boutique: ouvrirBoutique,
      agrandir: commencerAgrandir, troc: fenetreTroc, jouer: fenetreJouer, aller: allerJouer, boutiquePieces, sauver, majHud, imageHtml, devoiler: annoncerIle, etoiles: solde,
      choisir: (n, k) => { choisir(n, k); montrerCase(n, k, Math.max(cam.z, 56)); },
      gagnerEtoiles: (n) => ajouterEtoiles(n, 'chapitre'),
      feter: () => { for (const dx of [-3, 0, 3]) rendu.gerbe(ROCHER.x + 2 + dx * 0.6, ROCHER.y - 1, 'confettis', temps + 0.7); son.nouveau(); vibrer(30); },
      journee: () => journee.ouvrir(), musee: () => musee.ouvrir(), pecher: () => activites.pecher(),
      recherche: fenetreRecherche, texteVerrou, trouver: (type) => trouver(E, type),
      confettis: () => { for (const dx of [-2, 0, 2]) rendu.gerbe(cam.x + dx, cam.y - 1, 'confettis', temps + 0.2); son.nouveau(); vibrer(30); },
      decollage: () => { // le dernier chapitre : on regarde la fusée partir
        const f = trouver(E, 'fusee');
        if (!f) return false;
        const c = centreCase(f.ile, f.n, ...coord(f.cle));
        volerVers({ x: c.x, y: c.y - 2.2, z: Math.min(60, cam.h / 7) }, 1200);
        rendu.decollage(f.n, f.cle, temps + 1.2);
        for (const s of [4.5, 5.5, 6.5]) rendu.gerbe(c.x + (s - 5.5) * 1.6, c.y - 3, 'confettis', temps + s);
        setTimeout(() => { if (scene) son.decollage(); }, 1200);
        vibrer(60);
        return true;
      },
      revenirIle: () => volerVers(cameraPourIle(E.active), 900),
      regarderPhare: () => volerVers({ x: ROCHER.x + 2, y: ROCHER.y - 0.2, z: Math.max(cam.z, Math.min(76, cam.h / 5.2)) }, 900),
    });
    fetes = creerCalendrier({
      etat: () => E, scene: () => scene, fenetre, fermer: () => ui.fermerFenetre?.(''), guider: montrerGuide, jouer: fenetreJouer, sauver, majHud,
      confettis: () => { for (const dx of [-2, 0, 2]) rendu.gerbe(cam.x + dx, cam.y - 1, 'confettis', temps + 0.2); son.nouveau(); vibrer(30); },
      preparerBoutique: (type) => { ui.boutique = { ...ui.boutique, annonce: { onglet: 'decors', montrer: type } }; },
      poser: (type) => commencerPose('decorer', type),
    });
    const crediter = ({ etoiles = 0, pieces = 0 }) => { if (etoiles) ajouterEtoiles(etoiles, 'ile'); if (pieces) ajouterPieces(pieces, 'ile'); };
    const outils = {
      etat: () => E, scene: () => scene, saison, temps: () => ui.temps, nuit: () => ui.nuit, reduit, fenetre, fermer: () => ui.fermerFenetre?.(''), dire, guider: montrerGuide,
      sauver, majHud: () => { majHeure(); majHud(); }, vibrer, crediter, icone, duree, aller: allerJouer,
      feter: () => { for (const dx of [-2, 0, 2]) rendu.gerbe(cam.x + dx, cam.y - 1, 'confettis', temps + 0.1); son.nouveau(); },
      decorer: decorerPres, poser: (type) => commencerPose('decorer', type),
      batir: (type) => { const b = trouver(E, type); if (b) { choisir(b.n, b.cle); return montrerCase(b.n, b.cle); } return ouvrirBoutique({ onglet: 'batiments', montrer: type }); },
      pecher: (lieu) => activites.pecher(lieu), jardiner: () => activites.jardiner(), musee: (salle) => musee.ouvrir(salle), livre: (id, lieu) => livre.ouvrir(id, lieu), montrerPapillon,
    };
    journee = creerJournee(outils);
    activites = creerActivites(outils);
    livre = creerLivre(outils);
    musee = creerMusee(outils);
    majHeure();
    nouveauJour();
    construireScene();
    rendu = creerRendu(toile);
    vie = creerVie();
    vie.peupler(E);
    document.documentElement.classList.add('ile-ouverte');
    boussole = creerBoussole();
    taille.ecran = null;
    orienter();
    cam = cameraPourIle(E.active);
    cam = borner(cam, bornes());
    brancher();
    majHud();
    coucherEcran();
    dernier = performance.now();
    derniereAction = dernier;
    animation = requestAnimationFrame(boucle);
    horloge = setInterval(tic, 1000);
    accueillir();
    // pour tester (mode développeur) : l'état et les actions de l'écran
    if (modeDev()) window.ileDebug = { livre: () => livre, cibles: () => rendu.cibles, voeu: () => rendu.cibles.some((c) => c.genre === 'voeu'), journee, activites, musee, approcher, tic, annoncerNiveau, saison, cam: () => cam, E: () => E, ui: () => ui, finirVol: () => { if (ui.vol) { cam = ui.vol.vers; ui.vol = null; } }, cameraPourIle, CADRE_AGRANDIR, ouvrirBoutique, commencerPose, confirmerPose, commencerAgrandir, toucherEnAgrandissant, acheter, choisir, action, toucher, donnerConseil, rose: () => rose, fenetreTroc, fenetreSaison, fenetreTeinte, fenetreRose, fenetreOptions, fetes: () => fetes, tutoriel, suivreRose, volerVers, sauver, fenetreRecherche, annoncerScience, temps: () => temps, rendu: () => rendu, solde, fenetreProgression, fenetreBatisseurs, fenetreJouer, versEcran: (x, y) => versEcran(cam, x, y), centreCase: (n, x, y) => centreCase(E.iles[n], n, x, y) };
  },

  demonter() {
    definirFond([]);
    arreterVisite();
    cancelAnimationFrame(animation);
    clearInterval(horloge);
    clearTimeout(dire.minuterie);
    clearTimeout(montrerGuide.minuterie);
    window.removeEventListener('resize', surRedimension);
    screen.orientation?.removeEventListener?.('change', surRedimension);
    document.removeEventListener('keydown', surTouche);
    document.removeEventListener('visibilitychange', surVisibilite);
    window.removeEventListener('popstate', surRetour);
    couches = 0;
    popIgnores = 0;
    apresRetour = [];
    document.documentElement.classList.remove('ile-ouverte');
    redresserEcran();
    if (E) sauver();
    racine = null;
    scene = null;
  },
};
