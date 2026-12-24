// La pêche, en quatre temps : on lance et l'on attend ; le bouchon plonge, et plus on ferre vite, plus la prise a de chances d'être grosse ;
// on remonte la ligne en touchant quand le curseur passe dans le vert, d'autant plus vite et serré que le poisson est gros ; puis on le mesure.
// Rien n'est jamais perdu : un poisson manqué ou décroché laisse son appât. Règles et hasard : poissons.js et nature.js.
import { $, typo } from '../core/outils.js';
import { modeDev } from '../core/config.js';
import { son } from '../core/ambiance.js';
import { S, sprite } from '../core/tuiles.js';
import { terrainDe, coord, ilesOuvertes } from './regles.js';
import { pecher as prendre, connu, APPATS_MAX } from './nature.js';
import {
  POISSONS, RARETES, COLORIS, CLASSES, FIL, poissonsDe, quiMord, tirerColoris, tirerTaille, vitesseFerrage, classeTaille, combat, curseur, juger, placerZone, apresRate,
  enCm, comparaison, nomColoris, imagePoisson,
} from './poissons.js';
import { courbe } from './livre.js';

const TEMPS_FERRER = 3000; // ms : ensuite, il s'en va
const LATENCE = 35; // ms : entre l'image affichée et le doigt, au bénéfice de qui joue
const TIP = [25, 9]; // le bout de la canne, en % de la scène
const EAU = 37; // la surface, en % de la hauteur
const FOND = 88;

export const gainHtml = (o, g) => [g.etoiles ? `<span class="prix"><b>+${g.etoiles}</b>${o.icone('etoiles', 24)}</span>` : '', g.ble ? `<span class="prix"><b>+${g.ble}</b>${o.icone('ble', 24)}</span>` : ''].join('');

/** @param {object} o  les outils de index.js (voir activites.js), et livre(id) */
export function creerPeche(o) {
  const E = () => o.etat();
  /** Y a-t-il un étang quelque part ? */
  const aUnEtang = () => { const e = E(); return e.iles.slice(0, ilesOuvertes(e)).some((ile) => Object.keys(ile.terrain).some((k) => terrainDe(ile, ...coord(k)) === 'etang')); };

  async function pecher(lieuDemande = null) {
    const fond = $('#ile-fenetre', o.scene()), q = (s) => $(s, fond), saison = o.saison(), dev = modeDev();
    let lieu = lieuDemande || (aUnEtang() ? 'etang' : 'mer'), etat = 'pret', minuteries = [], image = 0, gel = 0, suite = null, essai = null;
    let lance = 0, alerte = 0, ligne = null, prise = null, message = '';
    const maintenant = () => performance.now(), vivant = () => fond.isConnected && q('.peche');
    const apres = (ms, f) => minuteries.push(setTimeout(() => { if (vivant()) f(); }, ms));
    const arreter = () => { minuteries.forEach(clearTimeout); minuteries = []; cancelAnimationFrame(image); };

    // ---------- Ce qui s'affiche ----------
    const consigne = () => {
      if (message) return message;
      if (etat === 'attente') return 'Chut… On attend que le bouchon plonge pour de bon.';
      if (etat === 'touche') return 'Ça mord ! Vite, touchez !';
      if (!E().nature.appats) return 'Plus d’appâts ! Il y en aura d’autres demain matin, et chaque partie jouée en donne un.';
      return o.temps().id === 'pluie' ? 'Il pleut : les poissons rares sont de sortie !' : 'Lancez votre ligne. Quand ça mord, plus vous êtes rapide, plus il peut être gros !';
    };
    const bas = () => {
      if (etat === 'combat') return `<div class="barre" aria-hidden="true"><span class="zone"><i></i></span><span class="curseur"></span></div><button class="gros orange" data-peche="tirer">Tirez !</button>`;
      const bouton = etat === 'prise' ? `<button class="gros bleu" data-peche="livre">Mon livre</button><button class="gros vert" data-peche="lancer">${E().nature.appats ? 'Relancer' : 'D’accord'}</button>`
        : etat === 'touche' ? '<button class="gros orange" data-peche="tirer">Ferrez !</button>'
          : etat === 'attente' ? '<button class="gros gris" data-peche="tirer">Patience…</button>'
            : `<button class="gros vert" data-peche="lancer" ${E().nature.appats ? '' : 'disabled'}>${etat === 'pret' ? 'Lancer la ligne' : 'Relancer'}</button>`;
      return `<p aria-live="polite">${etat === 'prise' ? '' : consigne()}</p>${bouton}`;
    };
    const haut = () => {
      const n = E().nature.appats, ici = poissonsDe(lieu, saison);
      if (etat === 'combat') return `<p class="peche-fil">Fil ${Array.from({ length: FIL }, (_, i) => `<i class="${i < ligne.fil ? '' : 'casse'}"></i>`).join('')}</p>`;
      return `<div class="onglets-lieu" role="tablist">${[['mer', 'La mer'], ['etang', 'L’étang']].map(([id, nom]) => `<button role="tab" data-lieu="${id}" aria-selected="${id === lieu}">${nom}</button>`).join('')}</div>
        <span class="appats" title="Appâts">${sprite(S.bouchon, 30)}<b>${dev ? '∞' : n}</b></span>
        <button class="bouton-livre" data-peche="livre" aria-label="Mon livre de pêche">${sprite(S.peche.livre, 34)}<b>${ici.filter((id) => connu(E(), id)).length}/${ici.length}</b></button>`;
    };
    const essais = () => (dev && ['pret', 'attente', 'manque', 'echappe'].includes(etat) ? `<p class="peche-essai">Le prochain, pour voir : ${[['mini', 'tout petit'], ['geant', 'géant'], ['dore', 'doré'], ['rare', 'légendaire']].map(([id, nom]) => `<button class="petit-bouton ${essai === id ? 'violet' : 'gris'}" data-essai="${id}">${nom}</button>`).join('')}</p>` : '');
    const ombres = () => { const ici = poissonsDe(lieu, saison); return [0, 1, 2, 3, 4].map((i) => `<i class="ombre" style="--i:${i};--h:${46 + ((i * 37) % 40)}%;--d:${15 + i * 4}s">${imagePoisson(ici[(i * 5 + 2) % ici.length], 30 + (i % 3) * 12)}</i>`).join(''); };
    const fondMarin = () => (lieu === 'mer'
      ? [['rocher', 6, 60], ['algue1', 24, 58], ['corail', 43, 48], ['coquillage', 62, 36], ['algue2', 74, 64], ['corail', 88, 60]]
      : [['algue1', 8, 50], ['rocher', 30, 44], ['algue2', 47, 56], ['coquillage', 66, 32], ['algue1', 80, 62]])
      .map(([nom, x, t], i) => `<i class="au-fond" style="left:${x}%;--i:${i}">${sprite(nom.startsWith('algue') ? S.peche.algue[nom.endsWith('1') ? 0 : 1] : S.peche[nom], t)}</i>`).join('');
    const scene = () => `<div class="peche-scene lieu-${lieu} s-${saison} ${o.nuit() > 0.6 ? 'nuit' : ''} ${o.temps().id === 'pluie' ? 'pluie' : ''}" data-peche="eau">
        <i class="nuage" style="left:46%;top:6%">${sprite(S.peche.nuage, 56)}</i><i class="nuage" style="left:80%;top:15%">${sprite(S.peche.nuage, 40)}</i>
        <div class="peche-eau">${fondMarin()}</div>${ombres()}
        ${lieu === 'etang' ? `<i class="surface" style="left:76%">${sprite(S.peche.nenuphar, 48)}</i><i class="surface" style="left:92%">${sprite(S.peche.roseau, 76)}</i>` : `<i class="surface" style="left:88%">${sprite(S.peche.bouee, 40)}</i>`}
        <div class="ponton"><i></i><i></i></div><span class="pecheur">${sprite(S.peche.pecheur[0], 64)}${sprite(S.peche.pecheur[1], 64)}</span>
        <svg class="ligne" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="canne" d="M12.6 29L${TIP[0]} ${TIP[1]}"/><path class="fil" d="M${TIP[0]} ${TIP[1]}Q40 14 58 ${EAU}"/></svg>
        <span class="bouchon">${sprite(S.bouchon, 44)}</span><span class="rond-eau"></span><span class="alerte" aria-hidden="true"><i></i><b>!</b></span><span class="au-bout" aria-hidden="true"></span>
        <div class="peche-haut"></div><p class="peche-mot" aria-live="polite" hidden></p><div class="peche-dessus"></div></div>`;
    const dessiner = () => {
      const c = q('.panneau-corps');
      if (!c) return;
      c.innerHTML = typo(`<div class="peche">${scene()}<div class="peche-bas"></div></div>`);
      changer('pret');
    };
    /** L'état change : le décor reste en place (les ombres continuent de nager), seuls les mots, les boutons et la carte changent. */
    function changer(nouveau, mot = '') {
      etat = nouveau;
      message = mot;
      const p = q('.peche');
      if (!p) return;
      p.className = `peche e-${etat}`;
      q('.peche-haut').innerHTML = typo(haut());
      q('.peche-bas').innerHTML = typo(bas());
      q('.peche-dessus').innerHTML = typo(etat === 'prise' ? cartePrise() : etat === 'combat' && Object.keys(E().nature.livre).length < 3 ? '<p class="peche-aide">Touchez quand le trait rouge est dans le vert. En plein dans le jaune, ça compte double !</p>' : essais());
    }
    /** Un mot au milieu de la scène, qui s'efface tout seul. */
    function crier(mot, genre = '') {
      const m = q('.peche-mot');
      if (!m) return;
      m.hidden = false;
      m.className = `peche-mot ${genre}`;
      m.textContent = typo(mot);
      if (!o.reduit()) m.animate([{ transform: 'translate(-50%, 0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, 0) scale(1.08)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%, -14px) scale(1)', opacity: 0 }], { duration: 950, easing: 'ease-out' });
      clearTimeout(crier.fin);
      crier.fin = setTimeout(() => { m.hidden = true; }, 930);
    }

    // ---------- 1. Lancer et attendre ----------
    function lancer() {
      if (dev) E().nature.appats = APPATS_MAX;
      if (!E().nature.appats) { prise = null; return changer('pret'); }
      arreter();
      prise = null;
      changer('attente');
      o.vibrer(8);
      son.pose();
      attendre();
    }
    function attendre(mot = '') {
      minuteries.forEach(clearTimeout);
      minuteries = [];
      lance = maintenant();
      if (mot) { message = mot; q('.peche-bas p').textContent = typo(mot); }
      const attente = 1900 + Math.random() * 3800;
      for (let t = 900 + Math.random() * 900; t < attente - 800; t += 900 + Math.random() * 1600) apres(t, () => { // il goûte, sans mordre : on ne bouge pas
        const b = q('.bouchon');
        if (b && !o.reduit()) b.animate([{ transform: 'translate(-50%, -50%)' }, { transform: 'translate(-50%, -30%) rotate(6deg)' }, { transform: 'translate(-50%, -50%)' }], { duration: 380 });
      });
      apres(attente, () => {
        changer('touche');
        alerte = maintenant();
        o.vibrer([60, 50, 60]);
        son.montee(7);
        apres(TEMPS_FERRER, () => changer('manque', 'Il a filé ! Ce n’est rien, votre appât est toujours là.'));
      });
    }

    // ---------- 2. Ferrer : la vitesse fait la taille ----------
    function ferrer() {
      const vitesse = vitesseFerrage(maintenant() - alerte);
      arreter();
      let id = quiMord(lieu, saison, { pluie: o.temps().id === 'pluie' }), coloris = tirerColoris();
      if (essai === 'rare') id = poissonsDe(lieu, saison).find((x) => POISSONS[x].rare === 5);
      if (essai === 'dore') coloris = 5;
      let cm = tirerTaille(id, vitesse);
      const pourVoir = essai !== null; // (mode développeur) un essai ne vaut que pour ce poisson, et rien ne s'écrit dans le livre
      if (essai === 'geant') cm = POISSONS[id].taille[1];
      if (essai === 'mini') cm = POISSONS[id].taille[0] * 0.4;
      essai = null;
      const c = combat(id, cm, E().nature.rates), classe = classeTaille(id, cm);
      ligne = { id, cm, coloris, classe, pourVoir, ...c, fait: 0, fil: FIL, centre: placerZone(c.zone), debut: maintenant() + 1000, y: FOND, dernier: 0 };
      gel = maintenant() + 500;
      changer('combat');
      o.vibrer(30);
      son.bois();
      crier(vitesse > 0.85 ? 'Quel réflexe !' : vitesse > 0.4 ? 'Bien ferré !' : 'De justesse !', vitesse > 0.85 ? 'or' : '');
      if (classe >= 3) apres(1000, () => { crier(classe === 4 ? 'Il est énorme !!' : 'Oh ! C’est un gros !', 'or'); o.vibrer([30, 40, 80]); });
      const bout = q('.au-bout');
      bout.innerHTML = imagePoisson(id, [30, 40, 54, 74, 104][classe]);
      poserZone();
      tourner();
    }
    function poserZone() { const z = q('.barre .zone'); if (z) { z.style.left = `${(ligne.centre - ligne.zone / 2) * 100}%`; z.style.width = `${ligne.zone * 100}%`; } }

    // ---------- 3. Remonter la ligne ----------
    function tourner() {
      if (etat !== 'combat' || !vivant()) return;
      const t = maintenant(), c = q('.barre .curseur'), bout = q('.au-bout'), fil = q('.ligne .fil');
      if (c) c.style.left = `${curseur(Math.max(0, t - ligne.debut), ligne.trajet) * 100}%`;
      const but = FOND - (FOND - EAU - 6) * Math.min(1, ligne.fait / ligne.coups);
      ligne.y += (but + (t < ligne.sursaut ? 10 : 0) - ligne.y) * 0.12;
      const x = 58 + (o.reduit() ? 0 : Math.sin(t / 260) * (2 + ligne.classe) + Math.sin(t / 97) * ligne.classe * 0.5);
      if (bout) { bout.style.left = `${x}%`; bout.style.top = `${ligne.y}%`; }
      fil?.setAttribute('d', `M${TIP[0]} ${TIP[1]}L${x.toFixed(1)} ${ligne.y.toFixed(1)}`);
      image = requestAnimationFrame(tourner);
    }
    function tirer() {
      const t = maintenant();
      if (t < Math.max(gel, ligne.debut) || t - ligne.dernier < 220) return;
      ligne.dernier = t;
      const coup = juger(curseur(Math.max(0, t - LATENCE - ligne.debut), ligne.trajet), ligne.centre, ligne.zone), barre = q('.barre');
      if (!coup) {
        const avant = ligne.fait;
        ligne.fil--;
        ligne.fait = apresRate(ligne.fait, ligne.classe);
        ligne.sursaut = t + 350;
        o.vibrer([18, 40, 18]);
        son.refus();
        if (!o.reduit()) barre?.animate([{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 180, iterations: 2 });
        if (ligne.fil <= 0) return echapper();
        crier(ligne.fait < avant ? 'Raté ! Il redescend !' : 'Raté !', 'non');
        q('.peche-haut').innerHTML = typo(haut());
        return;
      }
      ligne.fait += coup;
      o.vibrer(coup === 2 ? 25 : 14);
      son.montee(Math.min(12, 4 + ligne.fait + coup));
      if (ligne.fait >= ligne.coups) return attraper();
      crier(coup === 2 ? 'Parfait !' : 'Bien !', coup === 2 ? 'or' : 'oui');
      ligne.centre = placerZone(ligne.zone, ligne.centre);
      poserZone();
    }
    function echapper() {
      arreter();
      gel = maintenant() + 600;
      if (!ligne.pourVoir) { E().nature.rates++; o.sauver(); }
      changer('echappe', ['Il s’est décroché… Un tout petit malin ! Votre appât est toujours là.', 'Il s’est décroché ! Votre appât est toujours là.', 'Il s’est décroché ! Votre appât est toujours là.', 'Il s’est décroché ! C’était un beau morceau… L’appât est toujours là.', 'Oh non, le géant s’est décroché ! Il court encore… L’appât est toujours là.'][ligne.classe]);
    }

    // ---------- 4. Le mesurer ----------
    function attraper() {
      arreter();
      gel = maintenant() + 600;
      prise = prendre(ligne.pourVoir ? JSON.parse(JSON.stringify(E())) : E(), ligne, new Date());
      if (!prise) return changer('pret');
      prise.pourVoir = ligne.pourVoir;
      if (!prise.pourVoir) {
        if (prise.etoiles) o.crediter({ etoiles: prise.etoiles });
        o.sauver();
        o.majHud();
      }
      const fete = prise.nouveau || prise.classe === 4 || prise.coloris > 2 || POISSONS[prise.id].rare > 2;
      o.vibrer(fete ? [20, 60, 20, 60, 45] : 30);
      if (fete) son.victoire(); else son.rangee();
      changer('prise');
    }
    const cartePrise = () => {
      const { id, cm, coloris, classe, nouveau, record, avant, robe } = prise, sp = POISSONS[id], cl = CLASSES[classe], fete = classe === 4 || coloris > 2 || sp.rare > 2;
      return `<div class="carte-prise r-${sp.rare}"><div class="prise-image">${fete ? '<div class="rayons" aria-hidden="true"></div>' : ''}${imagePoisson(id, [72, 84, 100, 120, 144][classe], coloris)}</div>
        <div class="prise-fiche"><p class="prise-tags">${prise.pourVoir ? '<em class="essai">Essai, rien n’est noté</em>' : nouveau ? '<em class="neuf">Nouveau !</em>' : record ? '<em class="record">Nouveau record !</em>' : ''}<em class="rar r-${sp.rare}">${RARETES[sp.rare].nom}</em>${coloris ? `<em class="rar r-${COLORIS[coloris].rare}">Coloris ${nomColoris(id, coloris)}${robe ? ' : inédit !' : ''}</em>` : ''}</p>
          <p class="prise-nom"><b>${sp.nom}</b> <strong class="c-${cl.id}">${enCm(cm)}</strong></p>
          <p class="prise-mots"><b>${cl.nom}</b> : à peu près comme ${comparaison(cm)}.${!record && avant ? ` Votre record : ${enCm(avant)}.` : ''}</p>
          ${courbe(id, cm, avant)}
          <div class="prise-pied"><p>${sp.mot}</p><div class="prise-gain">${prise.pourVoir ? '' : gainHtml(o, prise)}</div></div></div></div>`;
    };

    // ---------- Le doigt ----------
    /** Ferrer et tirer se jouent dès que le doigt se pose, partout dans la scène : c'est une affaire de réflexe. */
    const auDoigt = (ev) => {
      if (!ev.target.closest('.peche') || ev.target.closest('[data-lieu], [data-essai], .bouton-livre')) return;
      if (etat === 'touche') ferrer();
      else if (etat === 'combat') tirer();
      else if (etat === 'attente' && maintenant() - lance > 600) {
        gel = maintenant() + 300;
        attendre('Trop tôt ! Il a eu peur… Attendez que le bouchon plonge.');
      }
    };
    const surClic = (ev) => {
      const b = ev.target.closest('[data-peche], [data-lieu], [data-essai]');
      if (!b || b.disabled) return;
      if (ev.detail === 0 && ['touche', 'combat'].includes(etat) && b.dataset.peche) return etat === 'touche' ? ferrer() : tirer(); // au clavier
      if (maintenant() < gel) return; // le même doigt, encore posé
      if (b.dataset.essai) { essai = essai === b.dataset.essai ? null : b.dataset.essai; q('.peche-dessus').innerHTML = typo(essais()); return; }
      if (b.dataset.lieu) {
        if (b.dataset.lieu === lieu && etat !== 'prise') return;
        if (b.dataset.lieu === 'etang' && !aUnEtang()) { q('.peche-bas p').textContent = 'Creusez d’abord un étang : touchez une case d’herbe, puis « Creuser ».'; return; }
        arreter(); lieu = b.dataset.lieu; prise = null;
        return dessiner();
      }
      if (b.dataset.peche === 'livre') { const id = prise?.id; suite = async () => { await o.livre(id, lieu); return pecher(lieu); }; return o.fermer(); }
      if (['attente', 'touche', 'combat'].includes(etat)) return;
      if (b.dataset.peche === 'lancer' || (b.dataset.peche === 'eau' && etat !== 'prise')) lancer();
    };
    fond.addEventListener('pointerdown', auDoigt);
    fond.addEventListener('click', surClic);
    const p = o.fenetre({ titre: 'La pêche', large: true, classe: 'activite-fenetre peche-fenetre', corps: '' });
    if (dev) E().nature.appats = APPATS_MAX;
    dessiner();
    await p;
    arreter();
    fond.removeEventListener('pointerdown', auDoigt);
    fond.removeEventListener('click', surClic);
    return suite?.();
  }

  return { pecher };
}
