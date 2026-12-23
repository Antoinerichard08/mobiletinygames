// Le tutoriel : une visite guidée par Rose, posée par-dessus le vrai écran.
// À chaque étape, un « projecteur » éclaire ce dont elle parle ; on avance avec « Suivant » (ou en touchant ce qui
// est éclairé), et on peut passer le tutoriel à tout moment. Chaque visite n'est proposée qu'une fois ;
// les menus « Options » permettent de la revoir.
import { chargerStyle } from './outils.js';
import { lire, ecrire } from './stockage.js';
import { mouvementReduit } from './mouvement.js';

if (typeof document !== 'undefined') chargerStyle(new URL('./visite.css', import.meta.url));

// ---------- Vue ou pas encore ? ----------
export const visiteVue = (id) => lire('tutoriel', {})[id] === true;
export const noterVisite = (id, vue = true) => ecrire('tutoriel', { ...lire('tutoriel', {}), [id]: vue });

/**
 * Où mettre la bulle pour ne pas cacher ce qui est éclairé : dessous, dessus, à droite, à gauche, sinon là où il reste le plus de place.
 * @param {{x: number, y: number, l: number, h: number} | null} cible
 * @param {{l: number, h: number}} carte
 * @param {{l: number, h: number}} ecran
 * @returns {{x: number, y: number, l?: number}}  l : une largeur réduite, quand la bulle ne tient pas en entier
 */
export function placer(cible, carte, ecran, bas = false) {
  const M = 10, E = 16; // marge au bord de l'écran, écart avec la cible
  const borner = (v, max) => Math.max(M, Math.min(v, max - M));
  if (!cible) return { x: Math.max(M, (ecran.l - carte.l) / 2), y: bas ? ecran.h - carte.h - M : Math.max(M, (ecran.h - carte.h) / 2) };
  const cx = borner(cible.x + cible.l / 2 - carte.l / 2, ecran.l - carte.l), cy = borner(cible.y + cible.h / 2 - carte.h / 2, ecran.h - carte.h);
  const places = [
    { libre: ecran.h - (cible.y + cible.h) - E - M - carte.h, x: cx, y: cible.y + cible.h + E },
    { libre: cible.y - E - M - carte.h, x: cx, y: cible.y - E - carte.h },
    { libre: ecran.l - (cible.x + cible.l) - E - M - carte.l, x: cible.x + cible.l + E, y: cy },
    { libre: cible.x - E - M - carte.l, x: cible.x - E - carte.l, y: cy },
  ];
  let p = places.find((q) => q.libre >= 0);
  if (!p) {
    // nulle part en entier : une bulle plus étroite, à côté, vaut mieux qu'une bulle qui cache
    const [droite, gauche] = [places[2].libre + carte.l, places[3].libre + carte.l], l = Math.max(droite, gauche);
    if (l >= 270) return { x: droite >= gauche ? cible.x + cible.l + E : cible.x - E - l, y: cy, l };
    p = places.reduce((a, b) => (b.libre > a.libre ? b : a));
  }
  return { x: borner(p.x, ecran.l - carte.l), y: borner(p.y, ecran.h - carte.h) };
}

/** Pas de retour à la ligne entre un guillemet (ou une ponctuation double) et son mot. */
const typo = (t) => t.replace(/« /g, '«\u00a0').replace(/ ([»!?:;])/g, '\u00a0$1');

let enCours = null;
/** Arrête la visite en cours sans la noter comme vue (on quitte l'écran). */
export function arreterVisite() {
  enCours?.(null);
}

/**
 * @param {object} o
 * @param {Element} o.hote              l'élément qui contient la visite (la page, ou la scène de l'île, qui peut être tournée)
 * @param {(el: Element) => {x, y, l, h}} o.cadre   la place d'un élément, dans le repère de l'hôte
 * @param {() => {l: number, h: number}} o.ecran
 * @param {(humeur: string) => string} o.portrait
 * @param {{ texte: string, humeur?: string, cible?: () => (Element | null | undefined), avant?: () => any, apres?: () => any,
 *   libre?: boolean, fait?: () => boolean, bravo?: string, suivant?: string }[]} o.etapes
 *   libre : on peut toucher l'écran derrière (pour essayer) ; fait : l'étape avance seule quand c'est vrai
 * @returns {{ fini: Promise<boolean | null>, suivant: () => void }}  fini : true au bout, false si passée, null si interrompue
 */
export function visiter({ hote, cadre, ecran, portrait, etapes }) {
  arreterVisite();
  const f = document.createElement('div');
  f.className = 'visite';
  f.setAttribute('role', 'dialog');
  f.setAttribute('aria-modal', 'true');
  f.setAttribute('aria-label', 'Tutoriel');
  f.innerHTML = `<div class="visite-trou"></div>
    <div class="visite-carte"><span class="visite-tete"></span>
      <div class="visite-corps"><p aria-live="polite"></p>
        <div class="visite-points" role="img"></div></div>
      <div class="visite-boutons"><button class="visite-passer">Passer le tutoriel</button><button class="visite-suivant"></button></div></div>`;
  hote.append(f);
  const trou = f.firstElementChild, carte = f.lastElementChild;
  const texte = f.querySelector('p'), points = f.querySelector('.visite-points'), tete = f.querySelector('.visite-tete');
  const suite = f.querySelector('.visite-suivant'), passer = f.querySelector('.visite-passer');
  let i = -1, image = 0, place = null, resolue = null, change = false, reussi = 0;
  const fini = new Promise((ok) => { resolue = ok; });

  function suivre() {
    image = requestAnimationFrame(suivre);
    const e = etapes[i];
    if (!e || change) return;
    const el = e.cible?.(), s = ecran();
    const c = el?.isConnected && el.offsetWidth ? cadre(el) : null;
    const M = 6;
    const vise = c ? { x: c.x - M, y: c.y - M, l: c.l + 2 * M, h: c.h + 2 * M } : null;
    trou.classList.toggle('vide', !vise);
    if (vise) {
      // le projecteur glisse d'un endroit à l'autre
      const v = place && !mouvementReduit() ? 0.22 : 1;
      place = place ? Object.fromEntries(Object.keys(vise).map((k) => [k, place[k] + (vise[k] - place[k]) * v])) : vise;
      Object.assign(trou.style, { transform: `translate(${place.x}px, ${place.y}px)`, width: `${place.l}px`, height: `${place.h}px` });
    } else place = null;
    const p = placer(vise, { l: Math.min(430, s.l - 20), h: carte.offsetHeight }, s, e.libre);
    carte.style.width = p.l ? `${Math.floor(p.l)}px` : '';
    carte.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    if (e.fait && !reussi && e.fait()) {
      reussi = 1;
      if (e.bravo) { texte.textContent = typo(e.bravo); tete.innerHTML = portrait('rit'); }
      const ici = i;
      setTimeout(() => { if (i === ici) aller(i + 1); }, 1100);
    }
  }

  async function aller(n) {
    if (change || !f.isConnected) return;
    change = true;
    carte.classList.add('cachee');
    await etapes[i]?.apres?.();
    if (n >= etapes.length) return finir(true);
    i = n;
    const e = etapes[i];
    await e.avant?.();
    if (!f.isConnected) return;
    reussi = 0;
    f.classList.toggle('libre', Boolean(e.libre));
    texte.innerHTML = typo(e.texte);
    tete.innerHTML = portrait(e.humeur || (e.cible ? 'montre' : 'calme'));
    points.innerHTML = etapes.map((_, k) => `<i class="${k < i ? 'fait' : k === i ? 'la' : ''}"></i>`).join('');
    points.setAttribute('aria-label', `Étape ${i + 1} sur ${etapes.length}`);
    const derniere = i === etapes.length - 1;
    suite.textContent = typo(e.suivant || (derniere ? 'J’ai compris !' : 'Suivant'));
    passer.hidden = derniere;
    change = false;
    carte.classList.remove('cachee');
    suite.focus({ preventScroll: true });
  }

  function finir(resultat) {
    if (!enCours) return;
    enCours = null;
    cancelAnimationFrame(image);
    window.removeEventListener('keydown', clavier, true);
    if (resultat === false) etapes[i]?.apres?.();
    f.remove();
    resolue(resultat);
  }
  const clavier = (e) => {
    if (e.key === 'Escape') finir(false);
    else if (e.key === 'ArrowRight') aller(i + 1);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  f.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target.closest('.visite-passer')) return finir(false);
    if (e.target.closest('.visite-suivant') || e.target === trou) return aller(i + 1);
    // toucher à côté : la bulle fait signe, sans rien déclencher
    if (!e.target.closest('.visite-carte') && !mouvementReduit()) texte.parentElement.animate([{ transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 260 });
  });
  window.addEventListener('keydown', clavier, true);
  enCours = finir;
  aller(0);
  suivre();
  return { fini, suivant: () => aller(i + 1) };
}
